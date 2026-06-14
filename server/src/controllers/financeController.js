const { Shift, User, ActivityLog, Fee, Product } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const logActivity = require('../utils/activityLogger');

// @desc    Start a new shift
// @route   POST /api/finance/shifts/start
// @access  Private (Admin/Supervisor)
exports.startShift = asyncHandler(async (req, res, next) => {
    // Check if user already has an open shift
    const existingShift = await Shift.findOne({
        employee_id: req.user._id,
        org_id: req.org_id,
        status: 'OPEN'
    });

    if (existingShift) {
        return res.status(400).json({
            success: false,
            message: 'You already have an open shift.'
        });
    }

    const shift = await Shift.create({
        employee_id: req.user._id,
        org_id: req.org_id,
        start_time: new Date(),
        initial_cash: 0, // Always start with 0 as per user request
        status: 'OPEN'
    });

    await logActivity(req, 'START_SHIFT', 'Shift', shift);

    res.status(201).json({
        success: true,
        data: shift
    });
});

// @desc    Get current open shift
// @route   GET /api/finance/shifts/current
// @access  Private
exports.getCurrentShift = asyncHandler(async (req, res, next) => {
    const shift = await Shift.findOne({
        employee_id: req.user._id,
        org_id: req.org_id,
        status: 'OPEN'
    });

    if (!shift) {
        return res.status(200).json({
            success: true,
            data: null,
            message: 'No open shift found.'
        });
    }

    // Aggregate fees collected by this user since shift.start_time
    const feesCollected = await Fee.aggregate([
        {
            $match: {
                'payments.received_by': req.user._id,
                'payments.payment_date': { $gte: shift.start_time },
                org_id: req.org_id
            }
        },
        { $unwind: '$payments' },
        {
            $match: {
                'payments.received_by': req.user._id,
                'payments.payment_date': { $gte: shift.start_time }
            }
        },
        {
            $group: {
                _id: '$payments.payment_method',
                total: { $sum: "$payments.amount" }
            }
        }
    ]);

    const cashFromFees = feesCollected.find(f => f._id === 'cash')?.total || 0;
    const bankFromFees = feesCollected.find(f => f._id === 'bank_transfer')?.total || 0;
    const walletFromFees = feesCollected.filter(f => ['mobile_wallet', 'vodafone_cash', 'fawry'].includes(f._id)).reduce((sum, f) => sum + f.total, 0);

    // Include cash from this shift's own product sales as well
    const cashFromSales = shift.sales.filter(s => s.payment_method === 'cash').reduce((sum, s) => sum + s.total_price, 0);
    const bankFromSales = shift.sales.filter(s => s.payment_method === 'bank_transfer').reduce((sum, s) => sum + s.total_price, 0);
    const walletFromSales = shift.sales.filter(s => ['mobile_wallet', 'vodafone_cash', 'fawry'].includes(s.payment_method)).reduce((sum, s) => sum + s.total_price, 0);

    const totalCash = cashFromFees + cashFromSales;
    const totalBank = bankFromFees + bankFromSales;
    const totalWallet = walletFromFees + walletFromSales;

    // Sync collected fields if they differ
    let needsSave = false;
    if (shift.cash_collected !== totalCash) {
        shift.cash_collected = totalCash;
        needsSave = true;
    }
    if (shift.bank_transfer_collected !== totalBank) {
        shift.bank_transfer_collected = totalBank;
        needsSave = true;
    }
    if (shift.mobile_wallet_collected !== totalWallet) {
        shift.mobile_wallet_collected = totalWallet;
        needsSave = true;
    }

    // Sync total_sales
    const calculatedSales = shift.sales.reduce((sum, s) => sum + s.total_price, 0);
    if (shift.total_sales !== calculatedSales) {
        shift.total_sales = calculatedSales;
        needsSave = true;
    }

    if (needsSave) await shift.save();

    res.status(200).json({
        success: true,
        data: shift
    });
});

// @desc    Record an expense
// @route   POST /api/finance/expenses
// @access  Private
exports.recordExpense = asyncHandler(async (req, res, next) => {
    const { description, amount, category } = req.body;

    const shift = await Shift.findOne({
        employee_id: req.user._id,
        status: 'OPEN'
    });

    if (!shift) {
        return res.status(400).json({
            success: false,
            message: 'No open shift. Please start a shift first.'
        });
    }

    shift.expenses.push({
        description,
        amount,
        category: category || 'Other',
        time: new Date()
    });

    // Security: Flag shift if expense is unusually high (Threshold: 500 EGP)
    if (amount > 500) {
        shift.is_flagged = true;
        shift.flag_reason = (shift.flag_reason ? shift.flag_reason + ' | ' : '') + `High value expense: ${amount} EGP`;
    }

    await shift.save();

    await logActivity(req, 'RECORD_EXPENSE', 'Shift', shift, { amount, description });

    res.status(200).json({
        success: true,
        data: shift
    });
});

// @desc    End a shift
// @route   POST /api/finance/shifts/end
// @access  Private
exports.endShift = asyncHandler(async (req, res, next) => {
    const { actual_cash, notes } = req.body;

    const shift = await Shift.findOne({
        employee_id: req.user._id,
        status: 'OPEN'
    });

    if (!shift) {
        return res.status(400).json({
            success: false,
            message: 'No open shift found.'
        });
    }

    // Calculate expected cash: initial cash + all cash collected (fees + sales) - expenses
    // cash_collected is synced from both Fee payments and shift product sales on each load
    const totalExpenses = shift.expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const expectedCash = shift.initial_cash + shift.cash_collected - totalExpenses;

    shift.end_time = new Date();
    shift.status = 'CLOSED';
    shift.actual_cash = actual_cash;
    shift.expected_cash = expectedCash;
    shift.difference = actual_cash - expectedCash;
    shift.notes = notes;

    // Security: Flag shift if difference is high (Threshold: 100 EGP)
    const DIFFERENCE_THRESHOLD = 100;
    if (Math.abs(shift.difference) > DIFFERENCE_THRESHOLD) {
        shift.is_flagged = true;
        shift.flag_reason = (shift.flag_reason ? shift.flag_reason + ' | ' : '') + `High discrepancy: ${shift.difference} EGP`;

        await logActivity(req, 'SHIFT_DISCREPANCY_ALERT', 'Shift', shift, {
            difference: shift.difference,
            expected: expectedCash,
            actual: actual_cash
        });
    }

    await shift.save();

    await logActivity(req, 'END_SHIFT', 'Shift', shift, {
        expected: expectedCash,
        actual: actual_cash,
        diff: shift.difference
    });

    res.status(200).json({
        success: true,
        data: shift
    });
});

// @desc    Update an expense
// @route   PUT /api/finance/expenses/:id
// @access  Private
exports.updateExpense = asyncHandler(async (req, res, next) => {
    const { description, amount, category } = req.body;

    const shift = await Shift.findOne({
        employee_id: req.user._id,
        org_id: req.org_id,
        status: 'OPEN',
        'expenses._id': req.params.id
    });

    if (!shift) {
        // Double check if shift exists but is CLOSED to provide better error/audit
        const closedShift = await Shift.findOne({
            employee_id: req.user._id,
            org_id: req.org_id,
            status: 'CLOSED',
            'expenses._id': req.params.id
        });

        if (closedShift) {
            await logActivity(req, 'UNAUTHORIZED_EDIT_ATTEMPT', 'Shift', closedShift, { expense_id: req.params.id, action: 'UPDATE' });
            return res.status(403).json({
                success: false,
                message: 'Cannot update expenses of a closed shift. This attempt has been logged.'
            });
        }

        return res.status(404).json({
            success: false,
            message: 'Expense not found in an open shift.'
        });
    }

    const expense = shift.expenses.id(req.params.id);
    if (description) expense.description = description;
    if (amount !== undefined) expense.amount = amount;
    if (category) expense.category = category;

    await shift.save();

    await logActivity(req, 'UPDATE_EXPENSE', 'Shift', shift, { expense_id: req.params.id, description, amount });

    res.status(200).json({
        success: true,
        data: shift
    });
});

// @desc    Delete an expense
// @route   DELETE /api/finance/expenses/:id
// @access  Private
exports.deleteExpense = asyncHandler(async (req, res, next) => {
    const shift = await Shift.findOne({
        employee_id: req.user._id,
        org_id: req.org_id,
        status: 'OPEN',
        'expenses._id': req.params.id
    });

    if (!shift) {
        // Double check if shift exists but is CLOSED
        const closedShift = await Shift.findOne({
            employee_id: req.user._id,
            org_id: req.org_id,
            status: 'CLOSED',
            'expenses._id': req.params.id
        });

        if (closedShift) {
            await logActivity(req, 'UNAUTHORIZED_EDIT_ATTEMPT', 'Shift', closedShift, { expense_id: req.params.id, action: 'DELETE' });
            return res.status(403).json({
                success: false,
                message: 'Cannot delete expenses of a closed shift. This attempt has been logged.'
            });
        }

        return res.status(404).json({
            success: false,
            message: 'Expense not found in an open shift.'
        });
    }

    shift.expenses.pull(req.params.id);
    await shift.save();

    await logActivity(req, 'DELETE_EXPENSE', 'Shift', shift, { expense_id: req.params.id });

    res.status(200).json({
        success: true,
        data: shift
    });
});

// @desc    Record a sale
// @route   POST /api/finance/sales
// @access  Private (Admin/Super Admin)
exports.recordSale = asyncHandler(async (req, res, next) => {
    const { product_id, quantity, payment_method, notes } = req.body;

    const shift = await Shift.findOne({
        employee_id: req.user._id,
        status: 'OPEN'
    });

    if (!shift) {
        return res.status(400).json({
            success: false,
            message: 'No open shift. Please start a shift first.'
        });
    }

    const product = await Product.findOne({ _id: product_id, org_id: req.org_id });
    if (!product || !product.is_active) {
        return res.status(404).json({
            success: false,
            message: 'Product not found or inactive'
        });
    }

    const qty = quantity || 1;

    // Check stock
    if (product.stock !== -1) {
        if (product.stock < qty) {
            return res.status(400).json({
                success: false,
                message: `Insufficient stock. Available: ${product.stock}`
            });
        }
        product.stock -= qty;
        await product.save();
    }

    const totalPrice = product.price * qty;

    const method = payment_method || 'cash';

    shift.sales.push({
        product_id: product._id,
        product_name: product.name_ar || product.name,
        quantity: qty,
        unit_price: product.price,
        total_price: totalPrice,
        payment_method: method,
        time: new Date(),
        sold_by: req.user._id,
        notes
    });

    shift.total_sales = shift.sales.reduce((sum, s) => sum + s.total_price, 0);

    // Track in shift-level collection fields
    if (method === 'cash') {
        shift.cash_collected = (shift.cash_collected || 0) + totalPrice;
    } else if (method === 'bank_transfer') {
        shift.bank_transfer_collected = (shift.bank_transfer_collected || 0) + totalPrice;
    } else if (['mobile_wallet', 'vodafone_cash', 'fawry'].includes(method)) {
        shift.mobile_wallet_collected = (shift.mobile_wallet_collected || 0) + totalPrice;
    }

    await shift.save();

    await logActivity(req, 'RECORD_SALE', 'Shift', shift, {
        product_name: product.name,
        quantity: qty,
        total_price: totalPrice,
        payment_method: payment_method || 'cash'
    });

    res.status(200).json({
        success: true,
        message: 'Sale recorded successfully',
        data: shift
    });
});

// @desc    Get shift history
// @route   GET /api/finance/shifts/history
// @access  Private (Super Admin)
exports.getShiftHistory = asyncHandler(async (req, res, next) => {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const skip = (page - 1) * limit;

    const filter = { org_id: req.org_id };
    if (req.user.role !== 'super_admin') {
        filter.employee_id = req.user._id;
    }
    if (req.query.status) {
        filter.status = req.query.status;
    }

    const [shifts, total] = await Promise.all([
        Shift.find(filter)
            .populate('employee_id', 'username personal_info')
            .sort({ end_time: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Shift.countDocuments(filter)
    ]);

    res.status(200).json({
        success: true,
        count: shifts.length,
        pagination: {
            current_page: page,
            total_pages: Math.ceil(total / limit),
            total_records: total,
            per_page: limit
        },
        data: shifts
    });
});

// @desc    Get flagged shifts for review
// @route   GET /api/finance/shifts/flagged
// @access  Private (Super Admin)
exports.getFlaggedShifts = asyncHandler(async (req, res, next) => {
    const shifts = await Shift.find({ is_flagged: true, org_id: req.org_id })
        .populate('employee_id', 'username personal_info')
        .sort('-createdAt')
        .lean();

    res.status(200).json({
        success: true,
        count: shifts.length,
        data: shifts
    });
});
