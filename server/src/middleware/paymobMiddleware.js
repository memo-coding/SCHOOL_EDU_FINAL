const crypto = require('crypto');
const { AppError } = require('./errorHandler');

/**
 * Verify Paymob HMAC to ensure webhook authenticity
 * Paymob sends a set of fields that must be concatenated and hashed with SHA512
 */
const verifyPaymobHMAC = (req, res, next) => {
    const { hmac } = req.query;
    const { obj } = req.body;

    if (!hmac || !obj) {
        return next(new AppError('Unauthorized: Missing HMAC or Payload', 401));
    }

    const hmacSecret = process.env.PAYMOB_HMAC_SECRET;
    if (!hmacSecret) {
        console.error('[Paymob] Error: PAYMOB_HMAC_SECRET not set in environment');
        return next(new AppError('Internal Server Error: Payment configuration missing', 500));
    }

    // Fields used in HMAC calculation as per Paymob documentation
    const fields = [
        obj.amount_cents,
        obj.created_at,
        obj.currency,
        obj.error_occured,
        obj.has_parent_transaction,
        obj.id,
        obj.integration_id,
        obj.is_3d_secure,
        obj.is_auth,
        obj.is_capture,
        obj.is_refunded,
        obj.is_standalone_payment,
        obj.is_voided,
        obj.order.id,
        obj.owner,
        obj.pending,
        obj.source_data.pan,
        obj.source_data.sub_type,
        obj.source_data.type,
        obj.success
    ];

    const concatenatedString = fields.join('');
    const calculatedHmac = crypto
        .createHmac('sha512', hmacSecret)
        .update(concatenatedString)
        .digest('hex');

    if (calculatedHmac !== hmac) {
        console.warn('[Paymob] HMAC Mismatch detected. Potential security threat.');
        return next(new AppError('Unauthorized: HMAC Mismatch', 401));
    }

    next();
};

module.exports = {
    verifyPaymobHMAC
};
