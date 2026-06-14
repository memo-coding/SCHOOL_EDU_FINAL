const express = require('express');
const router = express.Router();
const {
  getFees,
  getMyFees,
  getStudentFees,
  createFee,
  recordPayment,
  getClassFeeReport,
  updateFee,
  deleteFee,
  requestManualPaymentApproval,
  approveManualPayment,
  rejectManualPayment,
  getApprovals,
  getPaymentHistory
} = require('../controllers/feeController');
const { protect, checkPermission } = require('../middleware/auth');
const { feeValidators, mongoIdValidator, paginationValidator } = require('../middleware/validators');
const receiptUpload = require('../middleware/receiptUpload');

router.use(protect);

router.get('/my-fees', getMyFees);
router.get('/', checkPermission('fees', 'read'), paginationValidator, getFees);
router.get('/approvals', checkPermission('fees', 'read'), paginationValidator, getApprovals);
router.get('/payments-history', checkPermission('fees', 'read'), paginationValidator, getPaymentHistory);
router.get('/student/:student_id', checkPermission('fees', 'read'), getStudentFees);
router.get('/class/:class_id/report', checkPermission('reports', 'read'), getClassFeeReport);
router.post('/', checkPermission('fees', 'create'), feeValidators.create, createFee);
router.post('/payment', checkPermission('fees', 'update'), feeValidators.payment, recordPayment);
router.post('/:id/request-approval', receiptUpload.single('screenshot'), mongoIdValidator, requestManualPaymentApproval);
router.post('/:id/approve', checkPermission('fees', 'update'), mongoIdValidator, approveManualPayment);
router.post('/:id/reject', checkPermission('fees', 'update'), mongoIdValidator, rejectManualPayment);
router.put('/:id', checkPermission('fees', 'update'), mongoIdValidator, updateFee);
router.delete('/:id', checkPermission('fees', 'delete'), mongoIdValidator, deleteFee);

module.exports = router;
