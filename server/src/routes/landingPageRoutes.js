const express = require('express');
const router = express.Router();
const { getLandingPageBySlug, getLandingPageSettings, updateLandingPage } = require('../controllers/landingPageController');
const { protect, authorize } = require('../middleware/auth');

router.get('/slug/:slug', getLandingPageBySlug);

router.use(protect);
router.get('/settings', authorize('super_admin', 'admin'), getLandingPageSettings);
router.put('/settings', authorize('super_admin', 'admin'), updateLandingPage);

module.exports = router;
