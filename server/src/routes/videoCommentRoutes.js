const express = require('express');
const {
    getComments,
    createComment,
    deleteComment,
    moderateComment,
    pinComment,
    updateComment
} = require('../controllers/videoCommentController');
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// For nested use: router.use('/courses/:courseId/materials/:materialId/comments', ...)
const nestedRouter = express.Router({ mergeParams: true });
nestedRouter.use(protect);

nestedRouter.route('/')
    .get(getComments)
    .post(createComment);

// For standalone use: router.use('/comments', ...)
const standaloneRouter = express.Router();
standaloneRouter.use(protect);

standaloneRouter.route('/:id')
    .put(updateComment)
    .delete(deleteComment);

standaloneRouter.route('/:id/moderate')
    .put(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), moderateComment);

standaloneRouter.route('/:id/pin')
    .put(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), pinComment);

module.exports = {
    nestedRouter,
    standaloneRouter
};
