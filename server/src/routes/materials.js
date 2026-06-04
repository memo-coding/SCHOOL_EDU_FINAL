const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const { uploadMaterial, getMaterials, deleteMaterial, updateMaterial, markMaterialsViewed } = require('../controllers/materialController');
const upload = require('../middleware/upload');

router.use(protect);

router.route('/')
    .get(getMaterials)
    .post(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.fields([
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 }
    ]), uploadMaterial);

router.post('/mark-viewed', markMaterialsViewed);

router.route('/:id')
    .put(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.fields([
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 }
    ]), updateMaterial)
    .delete(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), deleteMaterial);

module.exports = router;

