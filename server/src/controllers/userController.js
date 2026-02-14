const User = require('../models/User');
const logActivity = require('../utils/activityLogger');

// @desc    Get all users
// @route   GET /api/users
// @access  Private
exports.getAllUsers = async (req, res, next) => {
    try {
        const query = {};
        if (req.query.role) {
            // Support comma-separated roles
            const roles = req.query.role.split(',');
            query.role = { $in: roles };
        }

        const users = await User.find(query).select('-password');

        res.status(200).json({
            success: true,
            count: users.length,
            data: users
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create new user
// @route   POST /api/users
// @access  Private
exports.createUser = async (req, res, next) => {
    try {
        const { username, email, password, role, personal_info } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this email or username already exists'
            });
        }

        // Create user
        const user = await User.create({
            username,
            email,
            password,
            role: (role === 'super_admin' && req.user.role !== 'super_admin') ? 'student' : (role || 'student'),
            personal_info
        });

        // Return user without password
        const userResponse = await User.findById(user._id).select('-password');

        res.status(201).json({
            success: true,
            data: userResponse
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
exports.updateUser = async (req, res, next) => {
    try {
        let user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Prevent password update through this route
        if (req.body.password) {
            delete req.body.password;
        }

        // Prevent non-super_admin from updating a super_admin or escalating a role to super_admin
        if (req.user.role !== 'super_admin') {
            if (user.role === 'super_admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to update a Super Admin account'
                });
            }
            if (req.body.role === 'super_admin') {
                delete req.body.role; // Don't allow role escalation
            }
        }

        user = await User.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        if (user) {
            await logActivity(req, 'UPDATE', user, {
                model: 'User',
                updatedFields: Object.keys(req.body)
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private
exports.deleteUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Prevent self-deletion
        if (req.params.id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account'
            });
        }

        // Log before deletion so we have the user data
        await logActivity(req, 'DELETE', user, { model: 'User' });

        await user.deleteOne();

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
            data: {}
        });
    } catch (error) {
        next(error);
    }
};
