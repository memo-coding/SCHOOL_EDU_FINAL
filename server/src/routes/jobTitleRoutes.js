const express = require('express');
const router = express.Router();
const {
    getJobTitles,
    createJobTitle,
    updateJobTitle,
    deleteJobTitle
} = require('../controllers/jobTitleController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin', 'super_admin'));

router.route('/')
    .get(getJobTitles)
    .post(createJobTitle);

router.route('/:id')
    .put(updateJobTitle)
    .delete(deleteJobTitle);

module.exports = router;
