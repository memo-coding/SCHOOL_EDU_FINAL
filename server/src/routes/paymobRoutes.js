const express = require('express');
const router = express.Router();
const { createPaymentIntent, handleWebhook } = require('../controllers/paymobController');
const { protect } = require('../middleware/auth');

// Webhook is public (vetted by HMAC/Source)
router.post('/webhook', handleWebhook);

// Intent creation is private
router.use(protect);
router.post('/intent', createPaymentIntent);

module.exports = router;
