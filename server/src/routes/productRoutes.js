const express = require('express');
const router = express.Router();
const { getProducts, createProduct, updateProduct, deleteProduct, checkoutProduct, getMyLibrary, uploadFile } = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const safeUpload = require('../middleware/upload');

const { checkSubscriptionLimit } = require('../middleware/subscriptionCheck');

router.use(protect);

router.get('/my-library', authorize('student'), getMyLibrary);
router.post('/checkout', authorize('student'), checkoutProduct);

router.get('/', authorize('admin', 'super_admin', 'teacher', 'student'), getProducts);
router.post('/', authorize('super_admin', 'teacher'), checkSubscriptionLimit('products'), createProduct);
router.post('/upload', authorize('super_admin', 'teacher'), safeUpload.single('file'), uploadFile);
router.put('/:id', authorize('super_admin', 'teacher'), updateProduct);
router.delete('/:id', authorize('super_admin', 'teacher'), deleteProduct);

module.exports = router;
