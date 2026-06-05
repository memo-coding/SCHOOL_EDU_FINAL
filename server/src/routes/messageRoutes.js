const express = require('express');
const router = express.Router();
const {
    sendMessage,
    getConversations,
    getConversation,
    getContacts,
    markAsRead
} = require('../controllers/messageController');

const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/conversations', getConversations);
router.get('/contacts', getContacts);
router.post('/', sendMessage);
router.get('/conversation/:userId', getConversation);
router.patch('/read/:userId', markAsRead);

module.exports = router;
