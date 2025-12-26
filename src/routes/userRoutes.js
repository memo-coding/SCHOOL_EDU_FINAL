const express = require('express');
const router = express.Router();
const { getAllUsers, createUser, updateUser, deleteUser } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
    .get(getAllUsers)
    .post(createUser);
router.route('/:id')
    .put(updateUser)
    .delete(deleteUser);

module.exports = router;
