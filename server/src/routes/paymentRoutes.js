const express = require('express');
const router = express.Router();
const {
    recordPayment,
    getPaymentHistory,
    getOrgPayments
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('system_owner'));

router.get('/history', getPaymentHistory);
router.get('/org/:orgId', getOrgPayments);

router.post('/', recordPayment);

module.exports = router;
