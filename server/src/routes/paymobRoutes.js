const express = require('express');
const router = express.Router();
const { createPaymentIntent, handleWebhook } = require('../controllers/paymobController');
const { protect } = require('../middleware/auth');
const { verifyPaymobHMAC } = require('../middleware/paymobMiddleware');

// Webhook is public (vetted by HMAC/Source)
router.post('/webhook', verifyPaymobHMAC, handleWebhook);

// Intent creation is private
router.use(protect);
router.post('/intent', createPaymentIntent);

module.exports = router;
