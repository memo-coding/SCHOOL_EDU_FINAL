const express = require('express');
const router = express.Router();
const {
    recordPayment,
    getPaymentHistory,
    getOrgPayments
} = require('../controllers/paymentController');
const { protect, authorize, requireSystemOwner, ownerRateLimiter } = require('../middleware/auth');

router.use(protect);
router.use(authorize('system_owner'));
router.use(requireSystemOwner);
router.use(ownerRateLimiter);

router.get('/history', getPaymentHistory);
router.get('/org/:orgId', getOrgPayments);

router.post('/', recordPayment);

module.exports = router;
