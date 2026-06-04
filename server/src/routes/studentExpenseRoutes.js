const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect, authorize, checkPermission } = require('../middleware/auth');
const {
  getStudentExpenses,
  createStudentExpense,
  updateStudentExpense,
  deleteStudentExpense,
  getStudentExpensesSummary
} = require('../controllers/studentExpenseController');

router.use(protect);

router.route('/')
  .get(authorize('super_admin', 'admin'), getStudentExpenses)
  .post(authorize('super_admin', 'admin'), createStudentExpense);

router.route('/:id')
  .put(authorize('super_admin', 'admin'), updateStudentExpense)
  .delete(authorize('super_admin', 'admin'), deleteStudentExpense);

router.get('/summary/:student_id', authorize('super_admin', 'admin'), getStudentExpensesSummary);

module.exports = router;
