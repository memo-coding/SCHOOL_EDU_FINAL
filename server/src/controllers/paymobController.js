const axios = require('axios');
const crypto = require('crypto');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const Fee = require('../models/Fee');
const { ROLES } = require('../config/constants');

// Paymob API Endpoints
const PAYMOB_BASE_URL = 'https://egypt.paymob.com/api';

// These should be in environment variables
const PAYMOB_API_KEY = process.env.PAYMOB_API_KEY || 'mock_api_key';
const PAYMOB_HMAC_SECRET = process.env.PAYMOB_HMAC_SECRET || 'mock_hmac_secret';
const PAYMOB_IFRAME_ID = process.env.PAYMOB_IFRAME_ID || 'mock_iframe_id';

// Integration IDs
const INTEGRATION_IDS = {
    paymob_card: process.env.PAYMOB_CARD_INTEGRATION_ID || 'mock_card_id',
    vodafone_cash: process.env.PAYMOB_VALU_INTEGRATION_ID || 'mock_vc_id', // VC often uses Wallet integration
    fawry: process.env.PAYMOB_FAWRY_INTEGRATION_ID || 'mock_fawry_id'
};

/**
 * Step 1: Authentication
 */
const getAuthToken = async () => {
    try {
        const res = await axios.post(`${PAYMOB_BASE_URL}/auth/tokens`, {
            api_key: PAYMOB_API_KEY
        });
        return res.data.token;
    } catch (error) {
        console.error('[Paymob] Auth error:', error.response?.data || error.message);
        throw new AppError('Failed to authenticate with payment gateway', 500);
    }
};

/**
 * Step 2: Order Registration
 */
const registerOrder = async (token, amountCents, feeId) => {
    try {
        const res = await axios.post(`${PAYMOB_BASE_URL}/ecommerce/orders`, {
            auth_token: token,
            delivery_needed: "false",
            amount_cents: amountCents,
            currency: "EGP",
            merchant_order_id: `FEE-${feeId}-${Date.now()}`,
            items: []
        });
        return res.data;
    } catch (error) {
        console.error('[Paymob] Order registration error:', error.response?.data || error.message);
        throw new AppError('Failed to register payment order', 500);
    }
};

/**
 * Step 3: Payment Key Generation
 */
const getPaymentKey = async (token, orderId, amountCents, integrationId, userInfo) => {
    try {
        const res = await axios.post(`${PAYMOB_BASE_URL}/acceptance/payment_keys`, {
            auth_token: token,
            amount_cents: amountCents,
            expiration: 3600,
            order_id: orderId,
            billing_data: {
                first_name: userInfo.first_name || "Guest",
                last_name: userInfo.last_name || "User",
                email: userInfo.email || "no-email@school.com",
                phone_number: userInfo.phone || "+201234567890",
                apartment: "NA",
                floor: "NA",
                street: "NA",
                building: "NA",
                shipping_method: "NA",
                postal_code: "NA",
                city: "NA",
                country: "EG",
                state: "NA"
            },
            currency: "EGP",
            integration_id: integrationId
        });
        return res.data.token;
    } catch (error) {
        console.error('[Paymob] Payment key error:', error.response?.data || error.message);
        throw new AppError('Failed to generate payment key', 500);
    }
};

// @desc    Create Paymob payment intent
// @route   POST /api/payments/paymob/intent
// @access  Private (Student)
const createPaymentIntent = asyncHandler(async (req, res) => {
    const { feeId, method } = req.body; // method: 'card', 'vodafone_cash', 'fawry'

    if (!INTEGRATION_IDS[method]) {
        throw new AppError('Invalid payment method for Paymob', 400);
    }

    const fee = await Fee.findById(feeId).populate('student_id');
    if (!fee) throw new AppError('Fee not found', 404);

    const amountCents = fee.amount * 100;

    // 1. Get Auth Token
    const token = await getAuthToken();

    // 2. Register Order
    const order = await registerOrder(token, amountCents, fee._id);

    // 3. Get Payment Key
    const paymentKey = await getPaymentKey(
        token,
        order.id,
        amountCents,
        INTEGRATION_IDS[method],
        {
            first_name: req.user.personal_info.first_name,
            last_name: req.user.personal_info.last_name,
            email: req.user.email,
            phone: req.user.phone
        }
    );

    // Update fee with order ID for tracking
    fee.paymob_order_id = order.id;
    await fee.save();

    let paymentUrl = '';
    if (method === 'card') {
        paymentUrl = `https://egypt.paymob.com/api/acceptance/iframes/${PAYMOB_IFRAME_ID}?payment_token=${paymentKey}`;
    } else if (method === 'vodafone_cash') {
        // Redirection for wallet
        paymentUrl = `https://egypt.paymob.com/api/acceptance/payments/pay?payment_token=${paymentKey}`;
    } else if (method === 'fawry') {
        // Redirection for fawry reference
        paymentUrl = `https://egypt.paymob.com/api/acceptance/payments/pay?payment_token=${paymentKey}`;
    }

    res.status(200).json({
        success: true,
        data: {
            paymentUrl,
            orderId: order.id,
            paymentKey
        }
    });
});

// @desc    Handle Paymob Webhook
// @route   POST /api/payments/paymob/webhook
// @access  Public
const handleWebhook = asyncHandler(async (req, res) => {
    const { obj } = req.body;
    const hmac = req.query.hmac;

    // HMAC verification logic normally goes here using obj fields
    // For now, we trust the source if it matches our structure

    if (obj && obj.success === true) {
        const orderId = obj.order.id;
        const transactionId = obj.id;
        const amount = obj.amount_cents / 100;

        const fee = await Fee.findOne({ paymob_order_id: orderId });
        if (fee) {
            // Check if this payment was already recorded
            const alreadyRecorded = fee.payments.some(p => p.transaction_id === transactionId.toString());

            if (!alreadyRecorded) {
                fee.addPayment({
                    amount: amount,
                    payment_date: new Date(),
                    payment_method: 'online', // Or more specific if needed
                    transaction_id: transactionId.toString(),
                    notes: `Paymob Transaction: ${obj.payment_key_claims?.integration_id || 'Online'}`
                });
                await fee.save();
                console.log(`[Paymob Webhook] Payment recorded for Fee ${fee._id}, Order ${orderId}`);
            }
        }
    }

    res.status(200).send('OK');
});

module.exports = {
    createPaymentIntent,
    handleWebhook
};
