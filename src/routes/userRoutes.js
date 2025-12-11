const express = require('express');
const router = express.Router();
const { getAllUsers, updateUser, deleteUser } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', getAllUsers);
router.route('/:id')
    .put(updateUser)
    .delete(deleteUser);

module.exports = router;
