const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    name_ar: {
        type: String,
        trim: true
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    category: {
        type: String,
        enum: ['books', 'uniform', 'supplies', 'other'],
        default: 'other'
    },
    description: {
        type: String,
        trim: true
    },
    stock: {
        type: Number,
        default: -1 // -1 = unlimited
    },
    is_active: {
        type: Boolean,
        default: true
    },
    is_digital: {
        type: Boolean,
        default: true
    },
    file_url: {
        type: String,
        trim: true
    },
    grade: {
        type: Number,
        min: 1,
        max: 15
    },
    subject_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
    },
    created_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

productSchema.index({ category: 1 });
productSchema.index({ is_active: 1 });

module.exports = mongoose.model('Product', productSchema);
