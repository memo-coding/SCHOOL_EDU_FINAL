const express = require('express');
const router = express.Router();
const {
    getOrganizationBySlug,
    getGlobalStats,
    getRevenueChart,
    getMapData,
    seedOrgLocations,
    getAllOrganizations,
    getOrganization,
    updateOrganization,
    deleteOrganization,
    createOrganization,
    blockOrganization,
    unblockOrganization,
    getMyOrganization,
    updateMyOrganization,
    getPaymentConfig,
    updatePaymentConfig,
    registerOrganization,
    approveOrganization
} = require('../controllers/organizationController');

const { protect, authorize, requireSystemOwner, ownerRateLimiter } = require('../middleware/auth');

router.get('/slug/:slug', getOrganizationBySlug);
router.post('/register', registerOrganization);
router.get('/global-stats', protect, authorize('system_owner'), requireSystemOwner, ownerRateLimiter, getGlobalStats);
router.get('/revenue-chart', protect, authorize('system_owner'), requireSystemOwner, ownerRateLimiter, getRevenueChart);
router.get('/map-data', protect, authorize('system_owner'), requireSystemOwner, ownerRateLimiter, getMapData);
router.post('/seed-locations', protect, authorize('system_owner'), requireSystemOwner, ownerRateLimiter, seedOrgLocations);

// Management Routes
router.use(protect);

router.get('/my-organization', authorize('super_admin', 'admin'), getMyOrganization);
router.patch('/my-organization', authorize('super_admin', 'admin'), updateMyOrganization);
router.get('/payment-config', authorize('super_admin', 'admin'), getPaymentConfig);
router.put('/payment-config', authorize('super_admin', 'admin'), updatePaymentConfig);

// System Owner Routes
router.use(authorize('system_owner'));
router.use(requireSystemOwner);
router.use(ownerRateLimiter);

router.route('/')
    .get(getAllOrganizations)
    .post(createOrganization);

router.patch('/:id/block', blockOrganization);
router.patch('/:id/unblock', unblockOrganization);
router.patch('/:id/approve', approveOrganization);

router.route('/:id')
    .get(getOrganization)
    .patch(updateOrganization)
    .delete(deleteOrganization);

module.exports = router;
