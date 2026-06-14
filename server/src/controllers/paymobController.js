const axios = require('axios');
const crypto = require('crypto');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const Fee = require('../models/Fee');
const Organization = require('../models/Organization');
const { ROLES } = require('../config/constants');
const { decrypt } = require('../utils/encryption');
const logger = require('../utils/logger');

// Paymob API Endpoints
const PAYMOB_BASE_URL = 'https://egypt.paymob.com/api';

/**
 * Resolve Paymob credentials for a given org_id.
 * Falls back to global env vars when org has no config.
 */
const getOrgPaymobConfig = async (orgId) => {
    let apiKey = process.env.PAYMOB_API_KEY || 'mock_api_key';
    let hmacSecret = process.env.PAYMOB_HMAC_SECRET || 'mock_hmac_secret';
    let iframeId = process.env.PAYMOB_IFRAME_ID || 'mock_iframe_id';
    let integrationIds = {
        paymob_card: process.env.PAYMOB_CARD_INTEGRATION_ID || 'mock_card_id',
        vodafone_cash: process.env.PAYMOB_VALU_INTEGRATION_ID || 'mock_vc_id',
        fawry: process.env.PAYMOB_FAWRY_INTEGRATION_ID || 'mock_fawry_id'
    };

    if (orgId) {
        try {
            const org = await Organization.findById(orgId).select('settings.paymob').lean();
            const pm = org?.settings?.paymob;
            if (pm) {
                if (pm.api_key) apiKey = decrypt(pm.api_key) || apiKey;
                if (pm.hmac_secret) hmacSecret = decrypt(pm.hmac_secret) || hmacSecret;
                if (pm.iframe_id) iframeId = pm.iframe_id;
                if (pm.card_integration_id) integrationIds.paymob_card = pm.card_integration_id;
                if (pm.vodafone_integration_id) integrationIds.vodafone_cash = pm.vodafone_integration_id;
                if (pm.fawry_integration_id) integrationIds.fawry = pm.fawry_integration_id;
            }
        } catch (err) {
            logger.warn('[Paymob] Failed to fetch org config, using defaults:', err.message);
        }
    }

    return { apiKey, hmacSecret, iframeId, integrationIds };
};

/**
 * Step 1: Authentication
 */
const getAuthToken = async (apiKey) => {
    if (apiKey === 'mock_api_key') return 'mock_auth_token';

    try {
        const res = await axios.post(`${PAYMOB_BASE_URL}/auth/tokens`, {
            api_key: apiKey
        });
        return res.data.token;
    } catch (error) {
        logger.error('[Paymob] Auth error:', error.response?.data || error.message);
        throw new AppError('Failed to authenticate with payment gateway', 500);
    }
};

/**
 * Step 2: Order Registration
 */
const registerOrder = async (token, amountCents, feeId, apiKey) => {
    if (apiKey === 'mock_api_key') return { id: `mock_order_${Date.now()}` };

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
        logger.error('[Paymob] Order registration error:', error.response?.data || error.message);
        throw new AppError('Failed to register payment order', 500);
    }
};

/**
 * Step 3: Payment Key Generation
 */
const getPaymentKey = async (token, orderId, amountCents, integrationId, userInfo) => {
    if (PAYMOB_API_KEY === 'mock_api_key') return 'mock_payment_key';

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
        logger.error('[Paymob] Payment key error:', error.response?.data || error.message);
        throw new AppError('Failed to generate payment key', 500);
    }
};

// @desc    Create Paymob payment intent
// @route   POST /api/payments/paymob/intent
// @access  Private (Student)
const createPaymentIntent = asyncHandler(async (req, res) => {
    const { feeId, method } = req.body; // method: 'card', 'vodafone_cash', 'fawry'

    const { apiKey, iframeId, integrationIds } = await getOrgPaymobConfig(req.org_id);

    if (!integrationIds[method]) {
        throw new AppError('Invalid payment method for Paymob', 400);
    }

    const fee = await Fee.findOne({ _id: feeId, org_id: req.org_id }).populate('student_id');
    if (!fee) throw new AppError('Fee not found', 404);

    // PRE-PAYMENT VALIDATION: Check if fee is already paid or cancelled
    if (fee.status === 'paid' || fee.status === 'cancelled') {
        throw new AppError(`Cannot pay for a fee that is already ${fee.status}`, 400);
    }

    // IDEMPOTENCY: Check if there's an active intent within the last 5 minutes to prevent double clicks
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    if (fee.paymob_order_id && fee.updatedAt > fiveMinutesAgo) {
        // Return existing order info if it's fresh
        return res.status(200).json({
            success: true,
            message: 'Reusing existing payment session',
            data: {
                orderId: fee.paymob_order_id,
                // Client will retry to get the payment URL or we can cache it
            }
        });
    }

    const amountCents = Math.round(fee.amount * 100);

    // 1. Get Auth Token
    const token = await getAuthToken(apiKey);

    // 2. Register Order
    const order = await registerOrder(token, amountCents, fee._id, apiKey);

    // 3. Get Payment Key
    const paymentKey = await getPaymentKey(
        token,
        order.id,
        amountCents,
        integrationIds[method],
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
    if (method === 'paymob_card') {
        paymentUrl = `https://egypt.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${paymentKey}`;
    } else {
        // Redirection for wallet (Vodafone Cash) and fawry reference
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
// @access  Public (Secured by HMAC)
const handleWebhook = asyncHandler(async (req, res) => {
    const { obj } = req.body;

    // HMAC verification is now handled by middleware verifyPaymobHMAC

    if (obj && obj.success === true) {
        const orderId = obj.order.id;
        const transactionId = obj.id;
        const amount = obj.amount_cents / 100;

        const fee = await Fee.findOne({ paymob_order_id: orderId, org_id: obj.merchant_order_id.split('-')[1] }); // Or just use the orderId, but best if we can verify org
        if (fee) {
            // Check if this payment was already recorded
            const alreadyRecorded = fee.payments.some(p => p.transaction_id === transactionId.toString());

            if (!alreadyRecorded) {
                // Prevent duplicate processing if multiple webhooks arrive almost simultaneously
                // We use findOneAndUpdate with condition for ultimate safety
                const updatedFee = await Fee.findOneAndUpdate(
                    {
                        _id: fee._id,
                        'payments.transaction_id': { $ne: transactionId.toString() }
                    },
                    {
                        $push: {
                            payments: {
                                amount: amount,
                                payment_date: new Date(),
                                payment_method: 'online',
                                transaction_id: transactionId.toString(),
                                notes: `Paymob Transaction: ${obj.payment_key_claims?.integration_id || 'Online'}`
                            }
                        }
                    },
                    { new: true }
                );

                if (updatedFee) {
                    await updatedFee.save(); // Triggers status recalculation if needed
                    logger.info(`[Paymob Webhook] Payment recorded for Fee ${fee._id}, Transaction ${transactionId}`);
                }
            }
        }
    }

    res.status(200).send('OK');
});

module.exports = {
    createPaymentIntent,
    handleWebhook
};
