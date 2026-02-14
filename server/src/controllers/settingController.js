const { Setting } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { encrypt, decrypt } = require('../utils/encryption');

const SENSITIVE_KEYS = ['whatsapp_token', 'paymob_api_key', 'smtp_password'];

const maskSensitiveValue = (value) => {
    if (!value || typeof value !== 'string') return value;
    if (value.length <= 8) return '********';
    return value.substring(0, 4) + '....' + value.substring(value.length - 4);
};

/**
 * @desc    Get setting by key
 * @route   GET /api/dashboard/settings/:key
 * @access  Private
 */
const getSetting = asyncHandler(async (req, res) => {
    const { key } = req.params;
    let setting = await Setting.findOne({ key });

    // Provide default value if not found
    if (!setting) {
        if (key === 'weekend_days') {
            setting = { key: 'weekend_days', value: [0, 6] }; // Default Sun/Sat
        } else if (key === 'week_start') {
            setting = { key: 'week_start', value: 0 }; // Default Sun
        }
    }

    let finalData = setting;
    if (setting && setting.toObject) {
        finalData = {
            ...setting.toObject(),
            value: SENSITIVE_KEYS.includes(key) ? maskSensitiveValue(decrypt(setting.value)) : setting.value
        };
    } else if (setting) {
        finalData = {
            ...setting,
            value: SENSITIVE_KEYS.includes(key) ? maskSensitiveValue(decrypt(setting.value)) : setting.value
        };
    }

    res.status(200).json({
        success: true,
        data: finalData
    });
});

/**
 * @desc    Update or create setting
 * @route   POST /api/dashboard/settings
 * @access  Private/Admin
 */
const updateSetting = asyncHandler(async (req, res) => {
    const { key, value, description } = req.body;

    if (!key || value === undefined) {
        return res.status(400).json({
            success: false,
            message: 'Key and value are required'
        });
    }

    let setting = await Setting.findOne({ key });
    const finalValue = SENSITIVE_KEYS.includes(key) ? encrypt(value) : value;

    if (setting) {
        setting.value = finalValue;
        if (description !== undefined) setting.description = description;
        await setting.save();
    } else {
        setting = await Setting.create({ key, value: finalValue, description });
    }

    res.status(200).json({
        success: true,
        data: setting
    });
});

module.exports = {
    getSetting,
    updateSetting,
    SENSITIVE_KEYS
};
