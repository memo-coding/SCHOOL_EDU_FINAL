const { JobTitle } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all job titles
// @route   GET /api/job-titles
// @access  Admin/Super Admin
const getJobTitles = asyncHandler(async (req, res) => {
    const jobTitles = await JobTitle.find({ org_id: req.org_id }).sort({ name: 1 });

    res.status(200).json({
        success: true,
        data: jobTitles
    });
});

// @desc    Create a new job title
// @route   POST /api/job-titles
// @access  Admin/Super Admin
const createJobTitle = asyncHandler(async (req, res) => {
    const { name, description } = req.body;

    const existingJobTitle = await JobTitle.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        org_id: req.org_id
    });

    if (existingJobTitle) {
        return res.status(400).json({
            success: false,
            message: 'Job title with this name already exists'
        });
    }

    const jobTitle = await JobTitle.create({
        name,
        description,
        org_id: req.org_id
    });

    res.status(201).json({
        success: true,
        data: jobTitle
    });
});

// @desc    Update a job title
// @route   PUT /api/job-titles/:id
// @access  Admin/Super Admin
const updateJobTitle = asyncHandler(async (req, res) => {
    const { name, description } = req.body;

    // Check if name is taken by another job title
    if (name) {
        const existingJobTitle = await JobTitle.findOne({
            _id: { $ne: req.params.id },
            name: { $regex: new RegExp(`^${name}$`, 'i') },
            org_id: req.org_id
        });

        if (existingJobTitle) {
            return res.status(400).json({
                success: false,
                message: 'Another job title with this name already exists'
            });
        }
    }

    const jobTitle = await JobTitle.findOneAndUpdate(
        { _id: req.params.id, org_id: req.org_id },
        { name, description },
        { new: true, runValidators: true }
    );

    if (!jobTitle) {
        return res.status(404).json({ success: false, message: 'Job title not found' });
    }

    res.status(200).json({
        success: true,
        data: jobTitle
    });
});

// @desc    Delete a job title
// @route   DELETE /api/job-titles/:id
// @access  Admin/Super Admin
const deleteJobTitle = asyncHandler(async (req, res) => {
    const jobTitle = await JobTitle.findOneAndDelete({
        _id: req.params.id,
        org_id: req.org_id
    });

    if (!jobTitle) {
        return res.status(404).json({ success: false, message: 'Job title not found' });
    }

    res.status(200).json({
        success: true,
        message: 'Job title deleted successfully'
    });
});

module.exports = {
    getJobTitles,
    createJobTitle,
    updateJobTitle,
    deleteJobTitle
};
