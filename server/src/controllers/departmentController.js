const { Department } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all departments
// @route   GET /api/departments
// @access  Admin/Super Admin
const getDepartments = asyncHandler(async (req, res) => {
    const departments = await Department.find({ org_id: req.org_id }).sort({ name: 1 });

    res.status(200).json({
        success: true,
        data: departments
    });
});

// @desc    Create a new department
// @route   POST /api/departments
// @access  Admin/Super Admin
const createDepartment = asyncHandler(async (req, res) => {
    const { name, description } = req.body;

    const existingDepartment = await Department.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        org_id: req.org_id
    });

    if (existingDepartment) {
        return res.status(400).json({
            success: false,
            message: 'Department with this name already exists'
        });
    }

    const department = await Department.create({
        name,
        description,
        org_id: req.org_id
    });

    res.status(201).json({
        success: true,
        data: department
    });
});

// @desc    Update a department
// @route   PUT /api/departments/:id
// @access  Admin/Super Admin
const updateDepartment = asyncHandler(async (req, res) => {
    const { name, description } = req.body;

    // Check if name is taken by another department
    if (name) {
        const existingDepartment = await Department.findOne({
            _id: { $ne: req.params.id },
            name: { $regex: new RegExp(`^${name}$`, 'i') },
            org_id: req.org_id
        });

        if (existingDepartment) {
            return res.status(400).json({
                success: false,
                message: 'Another department with this name already exists'
            });
        }
    }

    const department = await Department.findOneAndUpdate(
        { _id: req.params.id, org_id: req.org_id },
        { name, description },
        { new: true, runValidators: true }
    );

    if (!department) {
        return res.status(404).json({ success: false, message: 'Department not found' });
    }

    res.status(200).json({
        success: true,
        data: department
    });
});

// @desc    Delete a department
// @route   DELETE /api/departments/:id
// @access  Admin/Super Admin
const deleteDepartment = asyncHandler(async (req, res) => {
    const department = await Department.findOneAndDelete({
        _id: req.params.id,
        org_id: req.org_id
    });

    if (!department) {
        return res.status(404).json({ success: false, message: 'Department not found' });
    }

    res.status(200).json({
        success: true,
        message: 'Department deleted successfully'
    });
});

module.exports = {
    getDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment
};
