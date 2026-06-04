const express = require('express');
const router = express.Router();
const {
    createSubscription,
    getOrganizationSubscription,
    getAllSubscriptions,
    getOrgSubscriptionHistory,
    renewSubscription,
    getSubscriptionStats,
    suspendSubscription,
    getSubscriptionPlans,
    updateSubscriptionPlan
} = require('../controllers/subscriptionController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('system_owner'));

router.get('/plans', getSubscriptionPlans);
router.patch('/plans/:id', updateSubscriptionPlan);
router.get('/stats', getSubscriptionStats);
router.get('/history', getAllSubscriptions);
router.get('/org/:orgId', getOrganizationSubscription);
router.get('/org/:orgId/history', getOrgSubscriptionHistory);

router.post('/', createSubscription);
router.post('/:id/renew', renewSubscription);
router.patch('/:id/suspend', suspendSubscription);

module.exports = router;
