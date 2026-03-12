const { Product, Fee, Student, Class } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const logActivity = require('../utils/activityLogger');

// @desc    Get all active products
// @route   GET /api/products
// @access  Private (Admin/Super Admin/Teacher/Student)
exports.getProducts = asyncHandler(async (req, res) => {
    const filter = { org_id: req.org_id };
    if (req.query.category && req.query.category !== 'all') filter.category = req.query.category;
    if (req.query.grade && req.query.grade !== 'all') filter.grade = Number(req.query.grade);
    if (req.query.subject_id && req.query.subject_id !== 'all') filter.subject_id = req.query.subject_id;

    // Role-based restrictions for non-students
    if (req.user.role === 'student') {
        filter.is_active = true;

        const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id }).populate('class_id');
        if (student && student.class_id) {
            const studentGrade = student.class_id.grade;
            // Show products that:
            // 1. Have no grade assigned (general products)
            // 2. Are specifically for the student's grade
            filter.$or = [
                { grade: { $exists: false } },
                { grade: null },
                { grade: studentGrade }
            ];
        }
    } else if (req.user.role === 'teacher') {
        // Teachers only see products they created
        filter.created_by = req.user._id;
        if (req.query.active !== 'false') {
            filter.is_active = true;
        }
    } else if (req.query.active !== 'false') {
        filter.is_active = true;
    }

    const products = await Product.find(filter)
        .populate('created_by', 'personal_info')
        .populate('subject_id', 'subject_name subject_name_ar subject_code')
        .sort({ category: 1, name: 1 })
        .lean();

    res.status(200).json({
        success: true,
        count: products.length,
        data: products
    });
});

// @desc    Create a product
// @route   POST /api/products
// @access  Private (Super Admin/Teacher)
exports.createProduct = asyncHandler(async (req, res) => {
    const { name, name_ar, price, category, description, stock, file_url, is_digital, grade, subject_id } = req.body;

    const product = await Product.create({
        name,
        name_ar,
        price,
        category,
        description,
        stock: stock !== undefined ? stock : -1,
        file_url: file_url || '',
        is_digital: is_digital !== undefined ? is_digital : true,
        grade: grade === 'null' ? null : (grade || undefined),
        subject_id: subject_id === 'null' ? null : (subject_id || undefined),
        created_by: req.user._id,
        org_id: req.org_id
    });

    await logActivity(req, 'CREATE_PRODUCT', 'Product', product);

    const populated = await Product.findById(product._id)
        .populate('created_by', 'personal_info')
        .lean();

    res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: populated
    });
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private (Super Admin/Teacher)
exports.updateProduct = asyncHandler(async (req, res) => {
    const { name, name_ar, price, category, description, stock, is_active, file_url, is_digital, grade, subject_id } = req.body;

    const product = await Product.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!product) {
        return res.status(404).json({
            success: false,
            message: 'Product not found'
        });
    }

    // Role-based authorization: Only owner or super_admin can update
    if (req.user.role !== 'super_admin' && product.created_by.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Not authorized to update this product'
        });
    }

    if (name !== undefined) product.name = name;
    if (name_ar !== undefined) product.name_ar = name_ar;
    if (price !== undefined) product.price = price;
    if (category !== undefined) product.category = category;
    if (description !== undefined) product.description = description;
    if (stock !== undefined) product.stock = stock;
    if (is_active !== undefined) product.is_active = is_active;
    if (file_url !== undefined) product.file_url = file_url;
    if (is_digital !== undefined) product.is_digital = is_digital;
    if (grade !== undefined) product.grade = grade === 'null' ? null : grade;
    if (subject_id !== undefined) product.subject_id = subject_id === 'null' ? null : subject_id;

    await product.save();

    await logActivity(req, 'UPDATE_PRODUCT', 'Product', product);

    const populated = await Product.findOne({ _id: product._id, org_id: req.org_id })
        .populate('created_by', 'personal_info')
        .lean();

    res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        data: populated
    });
});

// @desc    Delete a product (soft delete - deactivate)
// @route   DELETE /api/products/:id
// @access  Private (Super Admin/Teacher)
exports.deleteProduct = asyncHandler(async (req, res) => {
    const product = await Product.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!product) {
        return res.status(404).json({
            success: false,
            message: 'Product not found'
        });
    }

    // Role-based authorization: Only owner or super_admin can delete
    if (req.user.role !== 'super_admin' && product.created_by.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Not authorized to delete this product'
        });
    }

    product.is_active = false;
    await product.save();

    await logActivity(req, 'DELETE_PRODUCT', 'Product', product);

    res.status(200).json({
        success: true,
        message: 'Product deactivated successfully',
        data: null
    });
});

// @desc    Student Checkout a Digital Product
// @route   POST /api/products/checkout
// @access  Private (Student)
exports.checkoutProduct = asyncHandler(async (req, res) => {
    const { productId } = req.body;

    if (!productId) {
        throw new AppError('Product ID is required', 400);
    }

    const product = await Product.findOne({ _id: productId, org_id: req.org_id });

    if (!product || !product.is_active) {
        throw new AppError('Product not found or unavailable', 404);
    }

    const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (!student) {
        throw new AppError('Student profile not found', 404);
    }

    // Check if student already owns it
    if (student.purchased_products && student.purchased_products.includes(product._id)) {
        throw new AppError('You already own this product', 400);
    }

    // Create a Fee instance for this product
    // Note: We use the product's price for the amount
    const fee = await Fee.create({
        student_id: student._id,
        academic_year: '2025/2026', // Ideally dynamic, hardcoded for now or derived from settings
        term: 'first', // Ideally derived
        fee_type: product.category === 'books' ? 'books' : 'other',
        description: `Store Purchase: ${product.name}`,
        amount: product.price,
        due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Due in 7 days
        status: 'pending',
        related_product_id: product._id,
        created_by: req.user._id,
        org_id: req.org_id
    });

    res.status(201).json({
        success: true,
        message: 'Fee generated successfully. Please proceed to payment.',
        data: {
            feeId: fee._id,
            amount: fee.amount
        }
    });
});

// @desc    Get Student's Library of Digital Products
// @route   GET /api/products/my-library
// @access  Private (Student)
exports.getMyLibrary = asyncHandler(async (req, res) => {
    const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id })
        .populate({
            path: 'purchased_products',
            select: 'name name_ar category description file_url'
        })
        .lean();

    if (!student) {
        throw new AppError('Student profile not found', 404);
    }

    res.status(200).json({
        success: true,
        count: student.purchased_products ? student.purchased_products.length : 0,
        data: student.purchased_products || []
    });
});
// @desc    Upload product file
// @route   POST /api/products/upload
// @access  Private (Super Admin/Teacher)
exports.uploadFile = asyncHandler(async (req, res) => {
    if (!req.file) {
        throw new AppError('Please upload a file', 400);
    }

    // Return the URL for the uploaded file
    // Assumes the file is accessible via a static route like /uploads/materials/
    const fileUrl = `/uploads/materials/${req.file.filename}`;

    res.status(200).json({
        success: true,
        data: fileUrl
    });
});
