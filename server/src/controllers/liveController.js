const { LiveSession, Student } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { getIO } = require('../socket');
const crypto = require('crypto');
const { RtcTokenBuilder, RtcRole } = require('agora-access-token');

const APP_ID = process.env.AGORA_APP_ID;
const APP_CERTIFICATE = process.env.AGORA_APP_CERTIFICATE;

if (!APP_ID || !APP_CERTIFICATE) {
    console.warn("WARNING: Agora App ID or Certificate not found in environment variables. Live streaming will not work.");
}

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
    let filter = { org_id: req.org_id };

    // Students only see sessions for their class
    if (req.user.role === 'student') {
        const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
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

    if (!title || !class_id || !subject_id || !scheduled_start) {
        throw new AppError('Title, Class, Subject, and Scheduled Start are required', 400);
    }

    // Prevent duplicate active sessions for the same teacher
    const existingSession = await LiveSession.findOne({
        teacher_id: req.user._id,
        org_id: req.org_id,
        status: { $in: ['scheduled', 'live'] }
    });
    if (existingSession) {
        throw new AppError('You already have an active or scheduled session. Please end it before creating a new one.', 400);
    }

    const session = await LiveSession.create({
        title,
        description,
        teacher_id: req.user._id,
        class_id,
        subject_id,
        org_id: req.org_id,
        scheduled_start,
        teacher_notes,
        link: 'pending' // Placeholder for model requirement
    });

    // Notify via socket
    const io = getIO();
    if (io) {
        // Need to populate data for frontend display consistency
        const populatedSession = await LiveSession.findOne({ _id: session._id, org_id: req.org_id })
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
    const session = await LiveSession.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!session) throw new AppError('Session not found', 404);

    if (session.teacher_id.toString() !== req.user._id.toString() && !['admin', 'super_admin'].includes(req.user.role)) {
        throw new AppError('Not authorized', 403);
    }

    const roomId = generateRoomId(session._id.toString());

    session.status = 'live';
    session.link = roomId;
    session.actual_start = new Date();
    await session.save();

    // Generate Agora Token for Teacher (Publisher)
    let agoraToken = null;
    if (APP_ID && APP_CERTIFICATE) {
        const expirationTimeInSeconds = 3600 * 24; // 24 hours
        const currentTimestamp = Math.floor(Date.now() / 1000);
        const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

        // Use 0 for consistency
        const uid = 0;

        agoraToken = RtcTokenBuilder.buildTokenWithUid(
            APP_ID,
            APP_CERTIFICATE,
            roomId,
            uid, // Use 0 for the teacher as well
            RtcRole.PUBLISHER,
            privilegeExpiredTs
        );
        console.log('--- Agora Token Generation (Teacher) ---');
        console.log('App ID:', APP_ID);
        console.log('App Cert:', APP_CERTIFICATE ? 'Exists' : 'MISSING');
        console.log('Channel (Room ID):', roomId);
        console.log('UID:', uid);
        console.log('Role:', RtcRole.PUBLISHER);
        console.log('Expiration (Ts):', privilegeExpiredTs);
        console.log('Token generated successfully');
        console.log('----------------------------------------');
    }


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
            roomId,
            agoraToken,
            appId: APP_ID
        }
    });
});

// @desc    Get session for joining
// @route   GET /api/live/:id/join
// @access  Private
exports.joinSession = asyncHandler(async (req, res) => {
    const session = await LiveSession.findOne({ _id: req.params.id, org_id: req.org_id })
        .populate('teacher_id', 'personal_info')
        .populate('subject_id', 'subject_name');

    if (!session) throw new AppError('Session not found', 404);
    if (session.status !== 'live') throw new AppError('Session is not live', 400);

    // Permission check
    if (req.user.role === 'student') {
        const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!student || student.class_id.toString() !== session.class_id.toString()) {
            throw new AppError('You are not authorized to join this class', 403);
        }
    }

    const roomId = generateRoomId(session._id.toString());

    // Generate Agora Token for Student (Subscriber)
    let agoraToken = null;
    if (APP_ID && APP_CERTIFICATE) {
        const expirationTimeInSeconds = 3600 * 24;
        const currentTimestamp = Math.floor(Date.now() / 1000);
        const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

        // Use 0 as UID for better compatibility with frontend that might not be passing the MongoDB _id correctly to Agora
        // or if we want to let Agora assign the UID. 
        // However, based on the frontend player, it uses `userId` prop. 
        // Let's use 0 (generic) to avoid type mismatches (string vs int) which is a common Agora error
        const uid = 0;

        agoraToken = RtcTokenBuilder.buildTokenWithUid(
            APP_ID,
            APP_CERTIFICATE,
            roomId,
            uid,
            RtcRole.SUBSCRIBER,
            privilegeExpiredTs
        );
        console.log('--- Agora Token Generation (Student) ---');
        console.log('App ID:', APP_ID);
        console.log('Channel:', roomId);
        console.log('UID:', uid);
        console.log('Role:', RtcRole.SUBSCRIBER);
        console.log('Token:', agoraToken);
        console.log('----------------------------------------');
    }

    res.status(200).json({
        success: true,
        data: {
            id: session._id,
            roomId,
            title: session.title,
            subject: session.subject_id?.subject_name,
            teacher: `${session.teacher_id.personal_info.first_name} ${session.teacher_id.personal_info.last_name}`,
            displayName: `${req.user.personal_info.first_name} ${req.user.personal_info.last_name}`,
            agoraToken,
            appId: APP_ID
        }
    });
});

// @desc    Update teacher notes
// @route   PATCH /api/live/:id/notes
// @access  Teacher
exports.updateNotes = asyncHandler(async (req, res) => {
    const session = await LiveSession.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!session) throw new AppError('Session not found', 404);

    if (session.teacher_id.toString() !== req.user._id.toString() && !['admin', 'super_admin'].includes(req.user.role)) {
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
    const session = await LiveSession.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!session) throw new AppError('Session not found', 404);

    // Authorization: Owner or Admin/Super Admin
    if (session.teacher_id.toString() !== req.user._id.toString() && !['admin', 'super_admin'].includes(req.user.role)) {
        throw new AppError('Not authorized to end this session', 403);
    }

    session.status = 'ended';
    session.actual_end = new Date();
    await session.save();

    // Notify via socket
    const io = getIO();
    if (io) {
        // Emit to the live session room so users currently watching get notified
        io.to(`live_session_${session._id.toString()}`).emit('live_session_ended', {
            id: session._id,
            status: 'ended'
        });
        // Also emit to the class room so users on the sessions list see the update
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
    const session = await LiveSession.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!session) throw new AppError('Session not found', 404);

    // Authorization: Owner or Admin/Super Admin
    if (session.teacher_id.toString() !== req.user._id.toString() && !['admin', 'super_admin'].includes(req.user.role)) {
        throw new AppError('Not authorized to delete this session', 403);
    }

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
