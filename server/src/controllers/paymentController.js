const { Payment, Organization, Subscription } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const recordPayment = asyncHandler(async (req, res) => {
    const { organization_id, subscription_id, amount, payment_method, notes, receipt_image } = req.body;

    if (!organization_id || !subscription_id || !amount || !payment_method) {
        throw new AppError('organization_id, subscription_id, amount, and payment_method are required', 400);
    }

    const subscription = await Subscription.findById(subscription_id);
    if (!subscription) throw new AppError('Subscription not found', 404);

    const payment = await Payment.create({
        organization: organization_id,
        subscription: subscription_id,
        amount,
        payment_method,
        status: 'completed',
        paid_by: req.user._id,
        paid_at: new Date(),
        notes,
        receipt_image,
        reference_number: `PAY-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
    });

    if (subscription.status !== 'active') {
        subscription.status = 'active';
        subscription.paid_at = new Date();
        subscription.paid_by = req.user._id;
        await subscription.save();
    }

    const org = await Organization.findById(organization_id);
    if (org) {
        org.subscription_status = 'active';
        await org.save();
    }

    const populated = await Payment.findById(payment._id)
        .populate('organization', 'name slug')
        .populate('subscription', 'plan_name start_date end_date')
        .populate('paid_by', 'username email');

    res.status(201).json({ success: true, data: populated });
});

const getPaymentHistory = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.org_id) filter.organization = req.query.org_id;

    const [payments, total] = await Promise.all([
        Payment.find(filter)
            .sort({ paid_at: -1 })
            .skip(skip)
            .limit(limit)
            .populate('organization', 'name slug')
            .populate('subscription', 'plan_name start_date end_date')
            .populate('paid_by', 'username email'),
        Payment.countDocuments(filter)
    ]);

    res.status(200).json({
        success: true,
        data: { payments, pagination: { total, page, pages: Math.ceil(total / limit) } }
    });
});

const getOrgPayments = asyncHandler(async (req, res) => {
    const payments = await Payment.find({ organization: req.params.orgId })
        .sort({ paid_at: -1 })
        .populate('subscription', 'plan_name start_date end_date')
        .populate('paid_by', 'username email');

    res.status(200).json({ success: true, data: payments });
});

module.exports = {
    recordPayment,
    getPaymentHistory,
    getOrgPayments
};
