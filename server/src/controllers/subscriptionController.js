const { Subscription, SubscriptionPlan, Organization, Payment } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const createSubscription = asyncHandler(async (req, res) => {
    const { organization_id, plan_id, payment_method, notes } = req.body;

    const organization = await Organization.findById(organization_id);
    if (!organization) throw new AppError('Organization not found', 404);

    const plan = await SubscriptionPlan.findById(plan_id);
    if (!plan || !plan.is_active) throw new AppError('Invalid subscription plan', 400);

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.duration_days);

    const subscription = await Subscription.create({
        organization: organization._id,
        plan: plan._id,
        plan_name: plan.name,
        price: plan.price,
        start_date: startDate,
        end_date: endDate,
        status: 'active',
        payment_method: payment_method || 'free',
        paid_by: payment_method && payment_method !== 'free' ? req.user._id : undefined,
        paid_at: payment_method && payment_method !== 'free' ? new Date() : undefined,
        notes
    });

    organization.subscription_plan = plan.name;
    organization.subscription_status = 'active';
    await organization.save();

    if (payment_method && payment_method !== 'free' && plan.price > 0) {
        await Payment.create({
            organization: organization._id,
            subscription: subscription._id,
            amount: plan.price,
            payment_method,
            status: 'completed',
            paid_by: req.user._id,
            paid_at: new Date(),
            notes: `Subscription payment for ${plan.label} plan`,
            reference_number: `SUB-${subscription._id.toString().slice(-8).toUpperCase()}`
        });
    }

    const populated = await Subscription.findById(subscription._id)
        .populate('organization', 'name slug')
        .populate('plan', 'name label price duration_days');

    res.status(201).json({ success: true, data: populated });
});

const getOrganizationSubscription = asyncHandler(async (req, res) => {
    const subscription = await Subscription.findOne({
        organization: req.params.orgId,
        status: 'active'
    }).populate('plan', 'name label price duration_days features')
      .populate('organization', 'name slug');

    if (!subscription) {
        return res.status(200).json({ success: true, data: null });
    }

    res.status(200).json({ success: true, data: subscription });
});

const getAllSubscriptions = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [subscriptions, total] = await Promise.all([
        Subscription.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('organization', 'name slug status')
            .populate('plan', 'name label price')
            .populate('paid_by', 'username email'),
        Subscription.countDocuments(filter)
    ]);

    res.status(200).json({
        success: true,
        data: { subscriptions, pagination: { total, page, pages: Math.ceil(total / limit) } }
    });
});

const getOrgSubscriptionHistory = asyncHandler(async (req, res) => {
    const subscriptions = await Subscription.find({ organization: req.params.orgId })
        .sort({ createdAt: -1 })
        .populate('plan', 'name label price duration_days')
        .populate('paid_by', 'username email');

    res.status(200).json({ success: true, data: subscriptions });
});

const renewSubscription = asyncHandler(async (req, res) => {
    const { payment_method, notes, receipt_image } = req.body;
    const oldSub = await Subscription.findById(req.params.id).populate('plan');
    if (!oldSub) throw new AppError('Subscription not found', 404);

    const plan = oldSub.plan;
    const startDate = oldSub.end_date > new Date() ? oldSub.end_date : new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.duration_days);

    oldSub.status = 'renewed';
    await oldSub.save();

    const newSub = await Subscription.create({
        organization: oldSub.organization,
        plan: plan._id,
        plan_name: plan.name,
        price: plan.price,
        start_date: startDate,
        end_date: endDate,
        status: 'active',
        renewed_from: oldSub._id,
        payment_method: payment_method || 'free',
        paid_by: req.user._id,
        paid_at: new Date(),
        notes
    });

    const org = await Organization.findById(oldSub.organization);
    org.subscription_status = 'active';
    await org.save();

    if (payment_method && plan.price > 0) {
        await Payment.create({
            organization: oldSub.organization,
            subscription: newSub._id,
            amount: plan.price,
            payment_method,
            status: 'completed',
            paid_by: req.user._id,
            paid_at: new Date(),
            notes: `Renewal: ${plan.label} plan`,
            receipt_image,
            reference_number: `REN-${newSub._id.toString().slice(-8).toUpperCase()}`
        });
    }

    const populated = await Subscription.findById(newSub._id)
        .populate('organization', 'name slug')
        .populate('plan', 'name label price duration_days');

    res.status(200).json({ success: true, data: populated });
});

const getSubscriptionStats = asyncHandler(async (req, res) => {
    const totalSubscriptions = await Subscription.countDocuments();
    const activeSubscriptions = await Subscription.countDocuments({ status: 'active' });
    const paidSubscriptions = await Subscription.countDocuments({
        payment_method: { $ne: 'free' },
        status: 'active'
    });
    const unpaidSubscriptions = await Subscription.countDocuments({
        $or: [
            { payment_method: 'free', status: 'active' },
            { status: 'expired' }
        ]
    });
    const totalRevenue = await Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.status(200).json({
        success: true,
        data: {
            total: totalSubscriptions,
            active: activeSubscriptions,
            paid: paidSubscriptions,
            unpaid: unpaidSubscriptions,
            revenue: totalRevenue[0]?.total || 0
        }
    });
});

const suspendSubscription = asyncHandler(async (req, res) => {
    const sub = await Subscription.findByIdAndUpdate(
        req.params.id,
        { status: 'suspended' },
        { new: true }
    );
    if (!sub) throw new AppError('Subscription not found', 404);

    const org = await Organization.findById(sub.organization);
    if (org) {
        org.subscription_status = 'suspended';
        await org.save();
    }

    res.status(200).json({ success: true, data: sub });
});

const cancelSubscription = asyncHandler(async (req, res) => {
    const sub = await Subscription.findByIdAndUpdate(
        req.params.id,
        { status: 'cancelled' },
        { new: true }
    );
    if (!sub) throw new AppError('Subscription not found', 404);

    const org = await Organization.findById(sub.organization);
    if (org) {
        org.subscription_status = 'cancelled';
        await org.save();
    }

    res.status(200).json({ success: true, data: sub });
});

const createSubscriptionPlan = asyncHandler(async (req, res) => {
    const { name, label, price, duration_days, max_students, max_classes, max_products, features, is_active } = req.body;
    if (!name || !label || price === undefined || !duration_days) {
        throw new AppError('name, label, price, and duration_days are required', 400);
    }
    const plan = await SubscriptionPlan.create({
        name, label, price, duration_days,
        max_students: max_students || 0,
        max_classes: max_classes || 0,
        max_products: max_products || 0,
        features: features || [],
        is_active: is_active !== undefined ? is_active : true
    });
    res.status(201).json({ success: true, data: plan });
});

const getSubscriptionPlans = asyncHandler(async (req, res) => {
    const filter = req.query.all ? {} : { is_active: true };
    const plans = await SubscriptionPlan.find(filter).sort({ price: 1 });
    res.status(200).json({ success: true, data: plans });
});

const updateSubscriptionPlan = asyncHandler(async (req, res) => {
    const { label, price, duration_days, max_students, max_classes, max_products, features, is_active } = req.body;
    const plan = await SubscriptionPlan.findByIdAndUpdate(
        req.params.id,
        { label, price, duration_days, max_students, max_classes, max_products, features, is_active },
        { new: true, runValidators: true }
    );
    if (!plan) throw new AppError('Plan not found', 404);
    res.status(200).json({ success: true, data: plan });
});

module.exports = {
    createSubscription,
    getOrganizationSubscription,
    getAllSubscriptions,
    getOrgSubscriptionHistory,
    renewSubscription,
    getSubscriptionStats,
    suspendSubscription,
    cancelSubscription,
    createSubscriptionPlan,
    getSubscriptionPlans,
    updateSubscriptionPlan
};
