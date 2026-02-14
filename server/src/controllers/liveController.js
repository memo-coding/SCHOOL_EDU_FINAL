const { LiveSession, Student } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { getIO } = require('../socket');
const crypto = require('crypto');

// Helper to generate secure room ID
const generateRoomId = (sessionId) => {
    return crypto.createHash('sha256')
        .update(sessionId + process.env.JWT_SECRET)
        .digest('hex')
        .substring(0, 12);
};

// @desc    Get all live sessions
// @route   GET /api/live
// @access  Private
exports.getSessions = asyncHandler(async (req, res) => {
    let filter = {};

    // Students only see sessions for their class
    if (req.user.role === 'student') {
        const student = await Student.findOne({ user_id: req.user._id });
        if (!student) throw new AppError('Student profile not found', 404);
        filter.class_id = student.class_id;
    }

    // Teachers only see their own sessions or sessions they are authorized for
    if (req.user.role === 'teacher') {
        filter.teacher_id = req.user._id;
    }

    const sessions = await LiveSession.find(filter)
        .populate('teacher_id', 'personal_info')
        .populate('subject_id', 'subject_name')
        .populate('class_id', 'class_name')
        .select(req.user.role === 'teacher' ? '+teacher_notes' : '')
        .sort('-createdAt');

    res.status(200).json({
        success: true,
        data: sessions
    });
});

// @desc    Create live session
// @route   POST /api/live
// @access  Teacher/Admin
exports.createSession = asyncHandler(async (req, res) => {
    const { title, description, class_id, subject_id, scheduled_start, teacher_notes } = req.body;

    const session = await LiveSession.create({
        title,
        description,
        teacher_id: req.user._id,
        class_id,
        subject_id,
        scheduled_start,
        teacher_notes,
        link: 'pending' // Will be generated on start
    });

    // Notify via socket
    const io = getIO();
    if (io) {
        // Need to populate data for frontend display consistency
        const populatedSession = await LiveSession.findById(session._id)
            .populate('teacher_id', 'personal_info')
            .populate('subject_id', 'subject_name')
            .populate('class_id', 'class_name');

        io.to(`class_${class_id}`).emit('live_session_created', populatedSession);
    }

    res.status(201).json({
        success: true,
        data: session
    });
});

// @desc    Start session (make it live)
// @route   PATCH /api/live/:id/start
// @access  Teacher/Admin
exports.startSession = asyncHandler(async (req, res) => {
    const session = await LiveSession.findById(req.params.id);
    if (!session) throw new AppError('Session not found', 404);

    if (session.teacher_id.toString() !== req.user._id.toString() && req.user.role !== 'admin' && req.user.role !== 'super_admin') {
        throw new AppError('Not authorized', 403);
    }

    const roomId = generateRoomId(session._id.toString());

    session.status = 'live';
    session.link = roomId;
    session.actual_start = new Date();
    await session.save();

    // Notify via socket
    const io = getIO();
    if (io) {
        io.to(`class_${session.class_id.toString()}`).emit('live_session_started', {
            id: session._id,
            title: session.title,
            subject: session.subject_id?.subject_name,
            roomId: roomId
        });
    }

    res.status(200).json({
        success: true,
        data: {
            ...session.toObject(),
            roomId
        }
    });
});

// @desc    Get session for joining
// @route   GET /api/live/:id/join
// @access  Private
exports.joinSession = asyncHandler(async (req, res) => {
    const session = await LiveSession.findById(req.params.id)
        .populate('teacher_id', 'personal_info')
        .populate('subject_id', 'subject_name');

    if (!session) throw new AppError('Session not found', 404);
    if (session.status !== 'live') throw new AppError('Session is not live', 400);

    // Permission check
    if (req.user.role === 'student') {
        const student = await Student.findOne({ user_id: req.user._id });
        if (!student || student.class_id.toString() !== session.class_id.toString()) {
            throw new AppError('You are not authorized to join this class', 403);
        }
    }

    const roomId = generateRoomId(session._id.toString());

    res.status(200).json({
        success: true,
        data: {
            roomId,
            title: session.title,
            subject: session.subject_id?.subject_name,
            teacher: `${session.teacher_id.personal_info.first_name} ${session.teacher_id.personal_info.last_name}`,
            displayName: `${req.user.personal_info.first_name} ${req.user.personal_info.last_name}`
        }
    });
});

// @desc    Update teacher notes
// @route   PATCH /api/live/:id/notes
// @access  Teacher
exports.updateNotes = asyncHandler(async (req, res) => {
    const session = await LiveSession.findById(req.params.id);
    if (!session) throw new AppError('Session not found', 404);

    if (session.teacher_id.toString() !== req.user._id.toString()) {
        throw new AppError('Not authorized', 403);
    }

    session.teacher_notes = req.body.teacher_notes;
    await session.save();

    res.status(200).json({
        success: true,
        message: 'Notes updated'
    });
});

// @desc    End session
// @route   PATCH /api/live/:id/end
// @access  Teacher/Admin
exports.endSession = asyncHandler(async (req, res) => {
    const session = await LiveSession.findById(req.params.id);
    if (!session) throw new AppError('Session not found', 404);

    session.status = 'ended';
    session.actual_end = new Date();
    await session.save();

    // Notify via socket
    const io = getIO();
    if (io) {
        io.to(`class_${session.class_id.toString()}`).emit('live_session_ended', {
            id: session._id,
            status: 'ended'
        });
    }

    res.status(200).json({
        success: true,
        data: session
    });
});

// @desc    Delete session
// @route   DELETE /api/live/:id
// @access  Teacher/Admin
exports.deleteSession = asyncHandler(async (req, res) => {
    const session = await LiveSession.findById(req.params.id);
    if (!session) throw new AppError('Session not found', 404);

    const classId = session.class_id.toString();
    await session.deleteOne();

    // Notify via socket
    const io = getIO();
    if (io) {
        io.to(`class_${classId}`).emit('live_session_deleted', {
            id: req.params.id
        });
    }

    res.status(200).json({
        success: true,
        data: {}
    });
});
