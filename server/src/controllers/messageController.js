const Message = require('../models/Message');
const User = require('../models/User');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
exports.sendMessage = asyncHandler(async (req, res) => {
    const { recipient, content, org_id, attachments, replyTo } = req.body;

    if (!recipient) {
        throw new AppError('Recipient is required', 400);
    }

    if ((!content || !content.trim()) && (!attachments || attachments.length === 0)) {
        throw new AppError('Content or attachments are required', 400);
    }

    const senderId = req.user._id || req.user.id;

    // For system_owner messages, org_id is the org of the recipient
    const messageOrgId = org_id || req.org_id || null;

    const messageData = {
        sender: senderId,
        recipient,
        content: content ? content.trim() : '',
        org_id: messageOrgId,
        attachments: attachments || []
    };

    if (replyTo) {
        messageData.replyTo = {
            _id: replyTo._id,
            content: replyTo.content,
            sender: replyTo.sender._id,
            attachments: replyTo.attachments || []
        };
    }

    const message = await Message.create(messageData);

    const populated = await Message.findById(message._id)
        .populate('sender', 'username personal_info role')
        .populate('recipient', 'username personal_info role')
        .populate('replyTo.sender', 'username personal_info role');

    res.status(201).json({
        success: true,
        data: populated
    });
});

// @desc    Get all conversations (list of unique users the current user has chatted with)
// @route   GET /api/messages/conversations
// @access  Private
exports.getConversations = asyncHandler(async (req, res) => {
    const currentUserId = req.user._id || req.user.id;

    // Aggregate to get the latest message per conversation partner
    const conversations = await Message.aggregate([
        {
            $match: {
                $or: [
                    { sender: currentUserId },
                    { recipient: currentUserId }
                ]
            }
        },
        { $sort: { createdAt: -1 } },
        {
            $group: {
                _id: {
                    $cond: [
                        { $eq: ['$sender', currentUserId] },
                        '$recipient',
                        '$sender'
                    ]
                },
                lastMessage: { $first: '$$ROOT' },
                unreadCount: {
                    $sum: {
                        $cond: [
                            { $and: [{ $eq: ['$recipient', currentUserId] }, { $eq: ['$read', false] }] },
                            1,
                            0
                        ]
                    }
                }
            }
        },
        { $sort: { 'lastMessage.createdAt': -1 } }
    ]);

    // Populate the partner user info
    const populated = await Promise.all(
        conversations.map(async (conv) => {
            const partner = await User.findById(conv._id)
                .select('username email personal_info role org_id');
            return {
                partner,
                lastMessage: conv.lastMessage,
                unreadCount: conv.unreadCount
            };
        })
    );

    // Filter out conversations where partner user no longer exists
    const valid = populated.filter(c => c.partner !== null);

    res.status(200).json({
        success: true,
        data: valid
    });
});

// @desc    Get conversation between two users
// @route   GET /api/messages/conversation/:userId
// @access  Private
exports.getConversation = asyncHandler(async (req, res) => {
    const currentUserId = req.user._id || req.user.id;
    const otherUserId = req.params.userId;

    const messages = await Message.find({
        $or: [
            { sender: currentUserId, recipient: otherUserId },
            { sender: otherUserId, recipient: currentUserId }
        ]
    })
    .sort({ createdAt: 1 })
    .populate('sender', 'username personal_info role')
    .populate('recipient', 'username personal_info role')
    .populate('replyTo.sender', 'username personal_info role');

    // Auto-mark messages sent to currentUser as read
    await Message.updateMany(
        { sender: otherUserId, recipient: currentUserId, read: false },
        { read: true }
    );

    res.status(200).json({
        success: true,
        data: messages
    });
});

// @desc    Get list of org super_admins for owner to start chats with
// @route   GET /api/messages/contacts
// @access  Private (system_owner only)
exports.getContacts = asyncHandler(async (req, res) => {
    if (req.user.role !== 'system_owner') {
        throw new AppError('Not authorized', 403);
    }

    const contacts = await User.find({ role: 'super_admin' })
        .select('username email personal_info role org_id')
        .populate('org_id', 'name slug status');

    res.status(200).json({
        success: true,
        data: contacts
    });
});

// @desc    Mark messages as read
// @route   PATCH /api/messages/read/:userId
// @access  Private
exports.markAsRead = asyncHandler(async (req, res) => {
    const currentUserId = req.user._id || req.user.id;
    const senderId = req.params.userId;

    await Message.updateMany(
        { sender: senderId, recipient: currentUserId, read: false },
        { read: true }
    );

    res.status(200).json({
        success: true,
        message: 'Messages marked as read'
    });
});

// @desc    Edit a message
// @route   PUT /api/messages/:id
// @access  Private
exports.editMessage = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
        throw new AppError('Content is required', 400);
    }

    const message = await Message.findById(id);

    if (!message) {
        throw new AppError('Message not found', 404);
    }

    // Only sender can edit
    if (message.sender.toString() !== (req.user._id || req.user.id).toString()) {
        throw new AppError('Not authorized to edit this message', 403);
    }

    message.content = content.trim();
    message.isEdited = true;
    await message.save();

    res.status(200).json({
        success: true,
        data: message
    });
});

// @desc    Delete a message
// @route   DELETE /api/messages/:id
// @access  Private
exports.deleteMessage = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const message = await Message.findById(id);

    if (!message) {
        throw new AppError('Message not found', 404);
    }

    // Only sender can delete
    if (message.sender.toString() !== (req.user._id || req.user.id).toString()) {
        throw new AppError('Not authorized to delete this message', 403);
    }

    message.isDeleted = true;
    message.content = ''; // optionally clear content
    await message.save();

    res.status(200).json({
        success: true,
        data: message
    });
});
