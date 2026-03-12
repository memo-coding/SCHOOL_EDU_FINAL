const { Organization, User } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// @desc    Get global platform stats for system owner
// @route   GET /api/organizations/global-stats
// @access  Private/SystemOwner
const getGlobalStats = asyncHandler(async (req, res) => {
    if (req.user.role !== 'system_owner') {
        throw new AppError('Not authorized to access global stats', 403);
    }

    const [totalOrgs, totalUsers, recentOrgs] = await Promise.all([
        Organization.countDocuments(),
        User.countDocuments(),
        Organization.find().sort({ createdAt: -1 }).limit(5).select('name slug status createdAt')
    ]);

    res.status(200).json({
        success: true,
        data: {
            totalOrgs,
            totalUsers,
            recentOrgs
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

    // Instead of hard delete, we might want to deactivate it
    organization.status = 'suspended';
    await organization.save();

    res.status(200).json({
        success: true,
        message: 'Organization suspended successfully'
    });
});

module.exports = {
    getOrganizationBySlug,
    getGlobalStats,
    getAllOrganizations,
    getOrganization,
    updateOrganization,
    deleteOrganization
};
