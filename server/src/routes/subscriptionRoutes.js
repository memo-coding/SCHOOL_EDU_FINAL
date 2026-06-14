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
    cancelSubscription,
    createSubscriptionPlan,
    getSubscriptionPlans,
    updateSubscriptionPlan
} = require('../controllers/subscriptionController');
const { protect, authorize, requireSystemOwner, ownerRateLimiter } = require('../middleware/auth');

router.use(protect);
router.use(authorize('system_owner'));
router.use(requireSystemOwner);
router.use(ownerRateLimiter);

router.get('/plans', getSubscriptionPlans);
router.post('/plans', createSubscriptionPlan);
router.patch('/plans/:id', updateSubscriptionPlan);
router.get('/stats', getSubscriptionStats);
router.get('/history', getAllSubscriptions);
router.get('/org/:orgId', getOrganizationSubscription);
router.get('/org/:orgId/history', getOrgSubscriptionHistory);

router.post('/', createSubscription);
router.post('/:id/renew', renewSubscription);
router.patch('/:id/suspend', suspendSubscription);
router.patch('/:id/cancel', cancelSubscription);

module.exports = router;
