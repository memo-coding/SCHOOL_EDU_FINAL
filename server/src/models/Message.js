const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        default: null,
        index: true
    },
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        trim: true,
        required: function () {
            // Content is only required if there are no attachments and the message isn't deleted
            return (!this.attachments || this.attachments.length === 0) && !this.isDeleted;
        }
    },
    isEdited: {
        type: Boolean,
        default: false
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    attachments: [{
        url: String,
        name: String,
        file_type: String
    }],
    replyTo: {
        _id: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
        content: String,
        sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        attachments: [{ url: String, name: String, file_type: String }]
    },
    read: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

messageSchema.index({ sender: 1, recipient: 1 });
messageSchema.index({ recipient: 1, sender: 1 });
messageSchema.index({ createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
