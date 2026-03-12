const express = require('express');
const router = express.Router();
const {
    getOrganizationBySlug,
    getGlobalStats,
    getAllOrganizations,
    getOrganization,
    updateOrganization,
    deleteOrganization
} = require('../controllers/organizationController');

const { protect, authorize } = require('../middleware/auth');

router.get('/slug/:slug', getOrganizationBySlug);
router.get('/global-stats', protect, authorize('system_owner'), getGlobalStats);

// Management Routes
router.use(protect);
router.use(authorize('system_owner'));

router.route('/')
    .get(getAllOrganizations);

router.route('/:id')
    .get(getOrganization)
    .patch(updateOrganization)
    .delete(deleteOrganization);

module.exports = router;
