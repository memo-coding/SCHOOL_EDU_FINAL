const express = require('express');
const router = express.Router();
const {
  getStudents,
  getStudent,
  getStudentDetails,
  createStudent,
  updateStudent,
  deleteStudent,
  requestStudentDeletion,
  handleStudentDeletionRequest,
  getHonorRoll
} = require('../controllers/studentController');
const { protect, checkPermission, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const { studentValidators, mongoIdValidator, paginationValidator } = require('../middleware/validators');

const { checkSubscriptionLimit } = require('../middleware/subscriptionCheck');

router.use(protect);

router.get('/honor-roll', checkPermission('students', 'read'), getHonorRoll);
router.get('/', checkPermission('students', 'read'), paginationValidator, getStudents);
router.get('/:id', checkPermission('students', 'read'), mongoIdValidator, getStudent);
router.get('/:id/details', checkPermission('students', 'read'), mongoIdValidator, getStudentDetails);
router.post('/', checkPermission('students', 'create'), checkSubscriptionLimit('students'), studentValidators.create, createStudent);
router.put('/:id', checkPermission('students', 'update'), studentValidators.update, updateStudent);
router.delete('/:id', authorize(ROLES.SUPER_ADMIN), mongoIdValidator, deleteStudent);
router.post('/:id/request-deletion', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), mongoIdValidator, requestStudentDeletion);
router.post('/:id/handle-deletion', authorize(ROLES.SUPER_ADMIN), mongoIdValidator, handleStudentDeletionRequest);

const studentSubjectRoutes = require('./studentSubjectRoutes');

router.use('/:studentId/subjects', studentSubjectRoutes);

module.exports = router;
