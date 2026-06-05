const mongoose = require('mongoose');
const { Organization, User, SubscriptionPlan, Subscription, Payment } = require('../models');
const Notification = require('../models/Notification');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// @desc    Get global platform stats for system owner
// @route   GET /api/organizations/global-stats
// @access  Private/SystemOwner
const getGlobalStats = asyncHandler(async (req, res) => {
    if (req.user.role !== 'system_owner') {
        throw new AppError('Not authorized to access global stats', 403);
    }

    const [totalOrgs, activeOrgs, pendingOrgs, totalUsers, recentOrgs, paidSubs, unpaidSubs, totalRevenue] = await Promise.all([
        Organization.countDocuments(),
        Organization.countDocuments({ status: 'active' }),
        Organization.countDocuments({ status: 'pending' }),
        User.countDocuments(),
        Organization.find().sort({ createdAt: -1 }).limit(5).select('name slug status createdAt subscription_plan'),
        Subscription.countDocuments({ payment_method: { $ne: 'free' }, status: 'active' }),
        Subscription.countDocuments({ $or: [{ payment_method: 'free', status: 'active' }, { status: 'expired' }] }),
        Payment.aggregate([
            { $match: { status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ])
    ]);

    const blockedOrgs = await Organization.countDocuments({ status: 'blocked' });

    res.status(200).json({
        success: true,
        data: {
            totalOrgs,
            activeOrgs,
            pendingOrgs,
            blockedOrgs,
            totalUsers,
            recentOrgs,
            subscriptions: {
                paid: paidSubs,
                unpaid: unpaidSubs,
                total: paidSubs + unpaidSubs
            },
            revenue: totalRevenue[0]?.total || 0
        }
    });
});

// @desc    Get organization by slug
// @route   GET /api/organizations/slug/:slug
// @access  Public
const getOrganizationBySlug = asyncHandler(async (req, res) => {
    const organization = await Organization.findOne({
        slug: req.params.slug,
        status: 'active'
    }).select('name slug type settings');

    if (!organization) {
        throw new AppError('Organization not found', 404);
    }

    res.status(200).json({
        success: true,
        data: organization
    });
});

// @desc    Get all organizations
// @route   GET /api/organizations
// @access  Private/SystemOwner
const getAllOrganizations = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const organizations = await Organization.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('owner_id', 'username email');

    const total = await Organization.countDocuments();

    res.status(200).json({
        success: true,
        data: {
            organizations,
            pagination: {
                total,
                page,
                pages: Math.ceil(total / limit)
            }
        }
    });
});

// @desc    Get single organization
// @route   GET /api/organizations/:id
// @access  Private/SystemOwner
const getOrganization = asyncHandler(async (req, res) => {
    const organization = await Organization.findById(req.params.id)
        .populate('owner_id', 'username email personal_info');

    if (!organization) {
        throw new AppError('Organization not found', 404);
    }

    res.status(200).json({
        success: true,
        data: organization
    });
});

// @desc    Update organization
// @route   PATCH /api/organizations/:id
// @access  Private/SystemOwner
const updateOrganization = asyncHandler(async (req, res) => {
    let organization = await Organization.findById(req.params.id);

    if (!organization) {
        throw new AppError('Organization not found', 404);
    }

    organization = await Organization.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        data: organization
    });
});

// @desc    Delete organization
// @route   DELETE /api/organizations/:id
// @access  Private/SystemOwner
const deleteOrganization = asyncHandler(async (req, res) => {
    const organization = await Organization.findById(req.params.id);

    if (!organization) {
        throw new AppError('Organization not found', 404);
    }

    if (organization.status === 'active') {
        throw new AppError('Cannot delete an active organization. Please block it first.', 400);
    }

    const { confirm_name } = req.body;
    if (!confirm_name || confirm_name !== organization.name) {
        throw new AppError('Please type the organization name exactly to confirm deletion', 400);
    }

    await Subscription.updateMany(
        { organization: organization._id },
        { status: 'cancelled' }
    );

    organization.deleted_at = new Date();
    organization.status = 'cancelled';
    await organization.save();

    res.status(200).json({
        success: true,
        message: 'Organization deleted successfully'
    });
});

// @desc    Create organization
// @route   POST /api/organizations
// @access  Private/SystemOwner
const createOrganization = asyncHandler(async (req, res) => {
    const { name, slug, type, settings, subscription_plan, admin_username, admin_email, admin_password, admin_first_name, admin_last_name } = req.body;

    if (!name) throw new AppError('Organization name is required', 400);
    if (!admin_username || !admin_email || !admin_password) {
        throw new AppError('Super admin username, email, and password are required', 400);
    }
    if (admin_password.length < 6) {
        throw new AppError('Super admin password must be at least 6 characters', 400);
    }

    const existingUser = await User.findOne({ $or: [{ email: admin_email }, { username: admin_username }] });
    if (existingUser) {
        throw new AppError('A user with this email or username already exists', 400);
    }

    const orgSlug = slug || name.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-');

    const existingOrg = await Organization.findOne({ slug: orgSlug });
    if (existingOrg) throw new AppError('An organization with this slug already exists', 400);

    const organization = await Organization.create({
        name,
        slug: orgSlug,
        type: type || 'center',
        owner_id: req.user._id,
        subscription_plan: subscription_plan || 'free',
        subscription_status: 'none',
        settings: settings || {}
    });

    const superAdminUser = await User.create({
        username: admin_username,
        email: admin_email,
        password: admin_password,
        role: 'super_admin',
        org_id: organization._id,
        personal_info: {
            first_name: admin_first_name || 'Super',
            last_name: admin_last_name || 'Admin',
            phones: [],
            addresses: []
        },
        is_active: true
    });

    const freePlan = await SubscriptionPlan.findOne({ name: 'free' });
    if (freePlan) {
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + freePlan.duration_days);

        await Subscription.create({
            organization: organization._id,
            plan: freePlan._id,
            plan_name: freePlan.name,
            price: 0,
            start_date: startDate,
            end_date: endDate,
            status: 'active',
            payment_method: 'free'
        });

        organization.subscription_status = 'active';
        await organization.save();
    }

    res.status(201).json({
        success: true,
        data: {
            organization,
            admin: {
                _id: superAdminUser._id,
                username: superAdminUser.username,
                email: superAdminUser.email,
                role: superAdminUser.role
            }
        }
    });
});

// @desc    Register a new organization (self-serve)
// @route   POST /api/organizations/register
// @access  Public
const registerOrganization = asyncHandler(async (req, res) => {
    const { name, slug, type, admin_username, admin_email, admin_password, admin_first_name, admin_last_name } = req.body;

    if (!name) throw new AppError('Organization name is required', 400);
    if (!admin_username || !admin_email || !admin_password) {
        throw new AppError('Admin username, email, and password are required', 400);
    }
    if (admin_password.length < 6) {
        throw new AppError('Admin password must be at least 6 characters', 400);
    }

    const existingUser = await User.findOne({ $or: [{ email: admin_email }, { username: admin_username }] });
    if (existingUser) {
        throw new AppError('A user with this email or username already exists', 400);
    }

    const orgSlug = slug || name.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-');
    const existingOrg = await Organization.findOne({ slug: orgSlug });
    if (existingOrg) throw new AppError('An organization with this slug already exists', 400);

    let systemOwner = await User.findOne({ role: 'system_owner' });
    let dummyOwnerId = systemOwner ? systemOwner._id : new mongoose.Types.ObjectId();

    const organization = await Organization.create({
        name,
        slug: orgSlug,
        type: type || 'center',
        owner_id: dummyOwnerId, // Temporarily assigned to system owner
        subscription_plan: 'free',
        subscription_status: 'none',
        status: 'pending',
        settings: {}
    });

    const superAdminUser = await User.create({
        username: admin_username,
        email: admin_email,
        password: admin_password,
        role: 'super_admin',
        org_id: organization._id,
        personal_info: {
            first_name: admin_first_name || 'Admin',
            last_name: admin_last_name || 'Admin',
            phones: [],
            addresses: []
        },
        is_active: true
    });

    res.status(201).json({
        success: true,
        message: 'Organization registered successfully. Please wait for approval.',
        data: {
            organization,
            admin: {
                _id: superAdminUser._id,
                username: superAdminUser.username,
                email: superAdminUser.email
            }
        }
    });
});

// @desc    Approve organization and start 30-day free trial
// @route   PATCH /api/organizations/:id/approve
// @access  Private/SystemOwner
const approveOrganization = asyncHandler(async (req, res) => {
    const organization = await Organization.findById(req.params.id);
    if (!organization) throw new AppError('Organization not found', 404);
    if (organization.status !== 'pending') throw new AppError('Organization is not pending', 400);

    organization.status = 'active';
    organization.subscription_status = 'active';
    
    // Check if free plan exists
    let freePlan = await SubscriptionPlan.findOne({ name: 'free' });
    if (!freePlan) {
        freePlan = await SubscriptionPlan.create({
            name: 'free',
            label: 'Free Trial',
            price: 0,
            duration_days: 30,
            features: { max_users: 100, max_courses: 5, max_storage_gb: 5, has_api_access: false, custom_branding: false }
        });
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 30); // 30 days free trial

    await Subscription.create({
        organization: organization._id,
        plan: freePlan._id,
        plan_name: 'Free Trial',
        price: 0,
        start_date: startDate,
        end_date: endDate,
        status: 'active',
        payment_method: 'free',
        reference_number: `TRIAL-${organization._id.toString().slice(-6).toUpperCase()}`
    });

    await organization.save();

    // Send notification to the org's super_admin
    try {
        const orgAdmin = await User.findOne({ org_id: organization._id, role: 'super_admin' });
        if (orgAdmin) {
            await Notification.create({
                recipient: orgAdmin._id,
                sender: req.user._id,
                org_id: organization._id,
                titleEn: '🎉 Account Approved!',
                titleAr: '🎉 تمت الموافقة على حسابك!',
                messageEn: `Your organization "${organization.name}" has been approved. Enjoy your 30-day free trial — no payment required!`,
                messageAr: `تمت الموافقة على منظمتك "${organization.name}". استمتع بالتجربة المجانية لمدة 30 يومًا — بدون رسوم!`,
                type: 'success'
            });
        }
    } catch (notifErr) {
        console.error('Failed to send approval notification:', notifErr.message);
    }

    res.status(200).json({ success: true, message: 'Organization approved and 30-day trial activated.', data: organization });
});

// @desc    Block organization
// @route   PATCH /api/organizations/:id/block
// @access  Private/SystemOwner
const blockOrganization = asyncHandler(async (req, res) => {
    const organization = await Organization.findById(req.params.id);
    if (!organization) throw new AppError('Organization not found', 404);

    organization.status = 'blocked';
    organization.subscription_status = 'suspended';
    organization.blocked_at = new Date();
    organization.blocked_by = req.user._id;
    await organization.save();

    await Subscription.updateMany(
        { organization: organization._id, status: 'active' },
        { status: 'suspended' }
    );

    res.status(200).json({ success: true, data: organization });
});

// @desc    Unblock organization
// @route   PATCH /api/organizations/:id/unblock
// @access  Private/SystemOwner
const unblockOrganization = asyncHandler(async (req, res) => {
    const organization = await Organization.findById(req.params.id);
    if (!organization) throw new AppError('Organization not found', 404);
    if (organization.status !== 'blocked') throw new AppError('Organization is not blocked', 400);

    organization.status = 'active';
    organization.subscription_status = 'active';
    organization.blocked_at = undefined;
    organization.blocked_by = undefined;
    await organization.save();

    await Subscription.updateMany(
        { organization: organization._id, status: 'suspended' },
        { status: 'active' }
    );

    res.status(200).json({ success: true, data: organization });
});

// @desc    Get current user's organization
// @route   GET /api/organizations/my-organization
// @access  Private/Admin
const getMyOrganization = asyncHandler(async (req, res) => {
    if (!req.org_id) {
        throw new AppError('No organization associated with this user', 400);
    }

    const organization = await Organization.findById(req.org_id);

    if (!organization) {
        throw new AppError('Organization not found', 404);
    }

    res.status(200).json({
        success: true,
        data: organization
    });
});

// @desc    Update current user's organization
// @route   PATCH /api/organizations/my-organization
// @access  Private/Admin
const updateMyOrganization = asyncHandler(async (req, res) => {
    if (!req.org_id) {
        throw new AppError('No organization associated with this user', 400);
    }

    const allowedUpdates = ['name', 'subdomain', 'settings'];
    const updates = {};

    Object.keys(req.body).forEach(key => {
        if (allowedUpdates.includes(key)) {
            updates[key] = req.body[key];
        }
    });

    if (updates.subdomain) {
        // Validate subdomain (lowercase, no spaces)
        updates.subdomain = updates.subdomain.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-');

        // Check if subdomain exists elsewhere
        const existingOrg = await Organization.findOne({ subdomain: updates.subdomain, _id: { $ne: req.org_id } });
        if (existingOrg) {
            throw new AppError('Subdomain already in use', 400);
        }
    }

    const organization = await Organization.findByIdAndUpdate(req.org_id, updates, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        data: organization
    });
});

module.exports = {
    getOrganizationBySlug,
    getGlobalStats,
    getAllOrganizations,
    getOrganization,
    updateOrganization,
    deleteOrganization,
    createOrganization,
    blockOrganization,
    unblockOrganization,
    getMyOrganization,
    updateMyOrganization,
    registerOrganization,
    approveOrganization
};
