const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
    id: String,
    type: { type: String, enum: ['hero', 'features', 'about', 'contact', 'courses', 'teachers', 'cta'] },
    order: Number,
    content: mongoose.Schema.Types.Mixed,
    isHidden: { type: Boolean, default: false }
});

const landingPageSchema = new mongoose.Schema({
    org_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, unique: true },
    template: { type: String, default: 'modern' },
    theme: {
        primaryColor: { type: String, default: '#3b82f6' },
        secondaryColor: { type: String, default: '#1d4ed8' },
        fontFamily: { type: String, default: 'Inter' }
    },
    sections: [sectionSchema],
    isPublished: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('LandingPage', landingPageSchema);
