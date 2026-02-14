const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const {
    getPendingCertificates,
    getIssuedCertificates,
    issueCertificate,
    getMyCertificates,
    createManualCertificate
} = require('../controllers/certificateController');

router.use(protect);

// Student routes
router.get('/me', authorize(ROLES.STUDENT), getMyCertificates);

// Admin routes
router.get('/pending', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), getPendingCertificates);
router.get('/issued', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), getIssuedCertificates);
router.post('/manual', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), createManualCertificate);
router.post('/:id/issue', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), issueCertificate);

module.exports = router;
