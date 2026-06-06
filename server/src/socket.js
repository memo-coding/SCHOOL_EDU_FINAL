const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');
const Teacher = require('./models/Teacher');
const ClassSubject = require('./models/ClassSubject');
const Message = require('./models/Message');
const LiveSession = require('./models/LiveSession');
const { ROLES } = require('./config/constants');
const { getContactsForUser, checkChatPermission } = require('./controllers/chatController');
const logger = require('./utils/logger');

let ioInstance;
const activeSessions = new Map(); // sessionId -> { hostSocketIds: Set, timeout: NodeTimer }

// OPTIMIZATION: Simple in-memory cache for user data
const userCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const RATE_LIMIT_WINDOW = 1000;
const RATE_LIMIT_MAX = 10;
const rateLimitMap = new Map();

const isRateLimited = (socketId, event) => {
    const key = `${socketId}:${event}`;
    const now = Date.now();
    const entry = rateLimitMap.get(key);
    if (!entry || now - entry.timestamp > RATE_LIMIT_WINDOW) {
        rateLimitMap.set(key, { count: 1, timestamp: now });
        return false;
    }
    entry.count++;
    return entry.count > RATE_LIMIT_MAX;
};

const getCachedUser = async (userId) => {
    const cached = userCache.get(userId);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.data;
    }
    const user = await User.findById(userId).lean();
    if (user) {
        if (userCache.size >= 10000) {
            const oldestKey = userCache.keys().next().value;
            userCache.delete(oldestKey);
        }
        userCache.set(userId, { data: user, timestamp: Date.now() });
    }
    return user;
};

const initializeSocket = (server) => {
    const allowedOrigins = process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : ['*'];

    ioInstance = socketIO(server, {
        cors: {
            origin: (origin, callback) => {
                if (!origin || allowedOrigins.includes('*')) return callback(null, true);
                if (allowedOrigins.indexOf(origin) === -1) {
                    return callback(new Error('CORS policy'), false);
                }
                return callback(null, true);
            },
            methods: ['GET', 'POST'],
            credentials: true
        },
        transports: ['websocket', 'polling']
    });

    const io = ioInstance;

    // OPTIMIZED: Authentication Middleware with lean()
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

            if (!token) {
                return next(new Error('Authentication error: No token provided'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // OPTIMIZED: Use cached user lookup
            const user = await getCachedUser(decoded.id);

            if (!user) {
                return next(new Error('Authentication error: User not found'));
            }

            socket.user = user;
            next();
        } catch (err) {
            next(new Error('Authentication error: Invalid token'));
        }
    });

    io.on('connection', async (socket) => {
        if (!socket.user) {
            logger.error('Socket connection without user data. Disconnecting.');
            return socket.disconnect(true);
        }

        const userId = socket.user._id.toString();
        logger.info(`User connected: ${socket.user.username} (${socket.user.role}) - ID: ${userId}`);

        // Join user-specific room
        socket.join(`user_${userId}`);

        // OPTIMIZED: Join rooms based on role with single aggregation
        const joinRooms = async () => {
            try {
                if (socket.user.role === ROLES.STUDENT) {
                    const student = await Student.findOne({ user_id: socket.user._id })
                        .select('class_id grade')
                        .lean();
                    if (student) {
                        if (student.class_id) socket.join(`class_${student.class_id.toString()}`);
                        if (student.grade) socket.join(`grade_${student.grade}`);
                    }
                } else if (socket.user.role === ROLES.TEACHER) {
                    // OPTIMIZED: Single query with distinct class IDs
                    const teacher = await Teacher.findOne({ user_id: socket.user._id }).select('_id').lean();
                    if (teacher) {
                        const classIds = await ClassSubject.distinct('class_id', {
                            'teachers.teacher_id': teacher._id
                        });
                        classIds.forEach(classId => {
                            if (classId) socket.join(`class_${classId.toString()}`);
                        });
                    }
                }
            } catch (err) {
                logger.error(`Error joining rooms for user ${userId}:`, err);
            }
        };

        await joinRooms();

        // Broadcast online status (org-scoped)
        if (socket.user.org_id) {
            socket.to(`org_${socket.user.org_id}`).emit('user_online', { userId: socket.user._id, org_id: socket.user.org_id });
        } else {
            socket.broadcast.emit('user_online', { userId: socket.user._id });
        }

        // Handle fetching contacts
        socket.on('get_contacts', async (callback) => {
            try {
                if (typeof callback !== 'function') return;
                const contacts = await getContactsForUser(socket.user);
                callback({ success: true, data: contacts });
            } catch (err) {
                logger.error(`Error fetching contacts for user ${userId}:`, err);
                if (typeof callback === 'function') {
                    callback({ success: false, error: 'Failed to fetch contacts' });
                }
            }
        });

        // Handle sending private messages
        socket.on('send_message', async (data, callback) => {
            if (isRateLimited(socket.id, 'send_message')) {
                if (typeof callback === 'function') return callback({ success: false, error: 'Rate limit exceeded' });
                return;
            }
            try {
                const { recipientId, content, attachments, replyTo } = data;

                if (!recipientId || (!content && (!attachments || attachments.length === 0))) {
                    if (typeof callback === 'function') {
                        return callback({ success: false, error: 'Recipient and content/attachments are required' });
                    }
                    return;
                }

                // Verify permission
                const canChat = await checkChatPermission(socket.user, recipientId);
                if (!canChat) {
                    if (typeof callback === 'function') {
                        return callback({ success: false, error: 'You are not allowed to chat with this user' });
                    }
                    return;
                }

                const createData = {
                    sender: socket.user._id,
                    recipient: recipientId,
                    org_id: socket.user.org_id,
                    content,
                    attachments: attachments || []
                };

                if (replyTo) {
                    createData.replyTo = {
                        _id: replyTo._id,
                        content: replyTo.content,
                        sender: replyTo.sender._id,
                        attachments: replyTo.attachments || []
                    };
                }

                const message = await Message.create(createData);

                const populated = await Message.findById(message._id)
                    .populate('sender', 'username personal_info role')
                    .populate('replyTo.sender', 'username personal_info role');

                const messageData = {
                    message: populated || message,
                    sender: {
                        _id: socket.user._id,
                        username: socket.user.username,
                        role: socket.user.role,
                        personal_info: socket.user.personal_info
                    }
                };

                // Emit to recipient
                io.to(`user_${recipientId}`).emit('new_message', messageData);

                // Don't emit back to sender to prevent self-notifications
                // The sender updates their UI via the callback/optimistic update
                // socket.to(`user_${userId}`).emit('new_message', messageData);

                if (typeof callback === 'function') {
                    callback({ success: true, data: populated || message });
                }

            } catch (err) {
                logger.error(`Error sending message from ${userId}:`, err);
                if (typeof callback === 'function') {
                    callback({ success: false, error: 'Failed to send message' });
                }
            }
        });

        // Edit a private message
        socket.on('edit_message', async (data, callback) => {
            if (isRateLimited(socket.id, 'edit_message')) {
                if (typeof callback === 'function') return callback({ success: false, error: 'Rate limit exceeded' });
                return;
            }
            try {
                const { messageId, newContent } = data;
                if (!messageId || !newContent?.trim()) {
                    if (typeof callback === 'function') callback({ success: false, error: 'Message ID and new content are required' });
                    return;
                }

                const message = await Message.findOne({ _id: messageId, sender: socket.user._id });
                if (!message || message.isDeleted) {
                    if (typeof callback === 'function') callback({ success: false, error: 'Message not found or cannot be edited' });
                    return;
                }

                message.content = newContent.trim();
                message.isEdited = true;
                await message.save();

                // Notify recipient
                io.to(`user_${message.recipient}`).emit('message_edited', {
                    messageId: message._id,
                    newContent: message.content,
                    recipientId: message.recipient,
                    senderId: message.sender
                });

                if (typeof callback === 'function') callback({ success: true, data: message });
            } catch (err) {
                logger.error(`Error editing message:`, err);
                if (typeof callback === 'function') callback({ success: false, error: 'Failed to edit message' });
            }
        });

        // Delete a private message
        socket.on('delete_message', async (data, callback) => {
            if (isRateLimited(socket.id, 'delete_message')) {
                if (typeof callback === 'function') return callback({ success: false, error: 'Rate limit exceeded' });
                return;
            }
            try {
                const { messageId } = data;
                if (!messageId) {
                    if (typeof callback === 'function') callback({ success: false, error: 'Message ID is required' });
                    return;
                }

                const message = await Message.findOne({ _id: messageId, sender: socket.user._id });
                if (!message) {
                    if (typeof callback === 'function') callback({ success: false, error: 'Message not found' });
                    return;
                }

                message.isDeleted = true;
                message.content = '';
                message.attachments = []; // Clear attachments
                await message.save();

                // Notify recipient
                io.to(`user_${message.recipient}`).emit('message_deleted', {
                    messageId: message._id,
                    recipientId: message.recipient,
                    senderId: message.sender
                });

                if (typeof callback === 'function') callback({ success: true, data: message });
            } catch (err) {
                logger.error(`Error deleting message:`, err);
                if (typeof callback === 'function') callback({ success: false, error: 'Failed to delete message' });
            }
        });

        // Typing indicators
        socket.on('typing', (data) => {
            const { recipientId } = data;
            if (recipientId) {
                socket.to(`user_${recipientId}`).emit('user_typing', { userId: socket.user._id });
            }
        });

        socket.on('stop_typing', (data) => {
            const { recipientId } = data;
            if (recipientId) {
                socket.to(`user_${recipientId}`).emit('user_stop_typing', { userId: socket.user._id });
            }
        });

        // Live Session Handlers
        socket.on('join_live_session', async (data) => {
            if (isRateLimited(socket.id, 'join_live_session')) return;
            const { sessionId } = data;
            if (sessionId) {
                const sessionRoom = `live_session_${sessionId}`;
                socket.join(sessionRoom);

                // Track hosts (Teacher, Admin, Super Admin)
                if ([ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(socket.user.role)) {
                    if (!activeSessions.has(sessionId)) {
                        activeSessions.set(sessionId, { hostSocketIds: new Set(), timeout: null });
                    }
                    const sessionData = activeSessions.get(sessionId);
                    sessionData.hostSocketIds.add(socket.id);

                    // Clear any pending auto-close timeout if a host joins
                    if (sessionData.timeout) {
                        clearTimeout(sessionData.timeout);
                        sessionData.timeout = null;
                        logger.info(`Auto-close cancelled for session ${sessionId} as host joined.`);
                    }
                }

                // Broadcast updated viewer count to the room
                const viewerCount = io.sockets.adapter.rooms.get(sessionRoom)?.size || 0;
                io.to(sessionRoom).emit('viewer_count_update', {
                    sessionId,
                    count: viewerCount
                });

                logger.info(`User ${userId} joined live session: ${sessionId}. Total viewers: ${viewerCount}`);
            }
        });

        const handleHostLeave = async (sessionId) => {
            if (!activeSessions.has(sessionId)) return;

            const sessionData = activeSessions.get(sessionId);
            sessionData.hostSocketIds.delete(socket.id);

            if (sessionData.hostSocketIds.size === 0) {
                // No hosts left, start auto-close timer (30 seconds)
                logger.info(`No hosts left in session ${sessionId}. Starting 30s auto-close timer...`);
                sessionData.timeout = setTimeout(async () => {
                    try {
                        const session = await LiveSession.findById(sessionId);
                        if (session && session.status === 'live') {
                            session.status = 'ended';
                            session.actual_end = new Date();
                            await session.save();

                            const sessionRoom = `live_session_${sessionId}`;
                            io.to(sessionRoom).emit('live_session_ended', {
                                id: sessionId,
                                status: 'ended'
                            });

                            // Also notify the class room
                            if (session.class_id) {
                                io.to(`class_${session.class_id.toString()}`).emit('live_session_ended', {
                                    id: sessionId,
                                    status: 'ended'
                                });
                            }

                            logger.info(`Session ${sessionId} auto-closed due to host inactivity.`);
                        }
                        activeSessions.delete(sessionId);
                    } catch (err) {
                        logger.error(`Error auto-closing session ${sessionId}:`, err);
                    }
                }, 30000);
            }
        };

        socket.on('leave_live_session', async (data) => {
            if (isRateLimited(socket.id, 'leave_live_session')) return;
            const { sessionId } = data;
            if (sessionId) {
                const sessionRoom = `live_session_${sessionId}`;
                socket.leave(sessionRoom);

                if ([ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(socket.user.role)) {
                    await handleHostLeave(sessionId);
                }

                const viewerCount = io.sockets.adapter.rooms.get(sessionRoom)?.size || 0;
                io.to(sessionRoom).emit('viewer_count_update', {
                    sessionId,
                    count: viewerCount
                });

                logger.info(`User ${userId} left live session: ${sessionId}. Total viewers: ${viewerCount}`);
            }
        });

        socket.on('send_live_comment', (data) => {
            if (isRateLimited(socket.id, 'send_live_comment')) return;
            const { sessionId, content, tempId } = data;
            if (sessionId && content) {
                const sessionRoom = `live_session_${sessionId}`;
                const commentData = {
                    id: new mongoose.Types.ObjectId().toString(),
                    tempId, // Send back tempId for optimistic matching
                    sessionId,
                    sender: {
                        _id: socket.user._id,
                        username: socket.user.username,
                        role: socket.user.role,
                        displayName: socket.user.personal_info ? `${socket.user.personal_info.first_name} ${socket.user.personal_info.last_name}` : socket.user.username
                    },
                    content,
                    timestamp: new Date()
                };

                // Use io.to(room).emit to send to everyone INCLUDING the sender
                // This ensures the sender gets the comment back and updates their UI
                io.to(sessionRoom).emit('live_comment', commentData);
            }
        });

        // Delete a live comment (owner or staff can delete)
        socket.on('delete_live_comment', (data) => {
            const { sessionId, commentId, commentSenderId } = data;
            if (!sessionId || !commentId) return;

            const isOwner = commentSenderId === socket.user._id.toString();
            const isStaff = [ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(socket.user.role);

            if (isOwner || isStaff) {
                const sessionRoom = `live_session_${sessionId}`;
                io.to(sessionRoom).emit('live_comment_deleted', { commentId, sessionId });
            }
        });

        // Edit a live comment (only owner can edit)
        socket.on('edit_live_comment', (data) => {
            const { sessionId, commentId, commentSenderId, newContent } = data;
            if (!sessionId || !commentId || !newContent?.trim()) return;

            const isOwner = commentSenderId === socket.user._id.toString();
            if (isOwner) {
                const sessionRoom = `live_session_${sessionId}`;
                io.to(sessionRoom).emit('live_comment_edited', {
                    commentId,
                    sessionId,
                    newContent: newContent.trim()
                });
            }
        });

        // OPTIMIZED: Mark messages as read with bulk update
        socket.on('mark_read', async (data) => {
            if (isRateLimited(socket.id, 'mark_read')) return;
            try {
                const { messageId, senderId } = data;
                if (messageId) {
                    await Message.findByIdAndUpdate(messageId, { read: true });
                } else if (senderId) {
                    await Message.updateMany(
                        { sender: senderId, recipient: socket.user._id, read: false },
                        { read: true }
                    );
                }
            } catch (error) {
                logger.error(`Error marking read for user ${userId}:`, error);
            }
        });

        socket.on('disconnecting', async () => {
            // Check if user was a host in any active sessions
            for (const [sessionId, sessionData] of activeSessions.entries()) {
                if (sessionData.hostSocketIds.has(socket.id)) {
                    await handleHostLeave(sessionId);
                }
            }
        });

        socket.on('disconnect', () => {
            if (socket.user) {
                logger.info(`User disconnected: ${socket.user.username}`);
                if (socket.user.org_id) {
                    socket.to(`org_${socket.user.org_id}`).emit('user_offline', { userId: socket.user._id, org_id: socket.user.org_id });
                } else {
                    socket.broadcast.emit('user_offline', { userId: socket.user._id });
                }
            }
        });

        // Error boundary for individual socket
        socket.on('error', (err) => {
            logger.error(`Socket error for user ${userId}:`, err);
        });
    });

    // Global io error handler
    io.on('error', (err) => {
        logger.error('Socket.io global error:', err);
    });
};

module.exports = {
    initializeSocket,
    getIO: () => ioInstance
};
