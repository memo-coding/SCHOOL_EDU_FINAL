const LandingPage = require('../models/LandingPage');
const Organization = require('../models/Organization');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

exports.getLandingPageBySlug = asyncHandler(async (req, res) => {
    const { slug } = req.params;
    const org = await Organization.findOne({ slug });
    if (!org) throw new AppError('Organization not found', 404);

    let landingPage = await LandingPage.findOne({ org_id: org._id });
    if (!landingPage) {
        // Return default structure if none exists
        landingPage = {
            template: 'modern',
            theme: { primaryColor: org.settings?.primary_color || '#3b82f6', secondaryColor: '#1d4ed8', fontFamily: 'Inter' },
            sections: [
                { id: 'sec-hero', type: 'hero', order: 0, content: { title: org.name, subtitle: 'Welcome to our platform', buttonText: 'Get Started' } },
                { id: 'sec-features', type: 'features', order: 1, content: { title: 'Our Features', items: [{title: 'Expert Teachers', desc: 'Learn from the best'}, {title: 'Interactive Courses', desc: 'Engaging content'}] } },
                { id: 'sec-cta', type: 'cta', order: 2, content: { title: 'Ready to join?', buttonText: 'Sign Up Now' } }
            ]
        };
    }

    res.status(200).json({ success: true, data: landingPage, org });
});

exports.getLandingPageSettings = asyncHandler(async (req, res) => {
    let landingPage = await LandingPage.findOne({ org_id: req.org_id });
    if (!landingPage) {
        const org = await Organization.findById(req.org_id);
        landingPage = await LandingPage.create({
            org_id: req.org_id,
            sections: [
                { id: 'sec-hero', type: 'hero', order: 0, content: { title: org.name, subtitle: 'Welcome to our platform', buttonText: 'Get Started' } },
                { id: 'sec-features', type: 'features', order: 1, content: { title: 'Our Features', items: [{title: 'Expert Teachers', desc: 'Learn from the best'}, {title: 'Interactive Courses', desc: 'Engaging content'}] } },
                { id: 'sec-cta', type: 'cta', order: 2, content: { title: 'Ready to join?', buttonText: 'Sign Up Now' } }
            ]
        });
    }
    res.status(200).json({ success: true, data: landingPage });
});

exports.updateLandingPage = asyncHandler(async (req, res) => {
    const { template, theme, sections, isPublished } = req.body;
    let landingPage = await LandingPage.findOne({ org_id: req.org_id });
    
    if (!landingPage) {
        landingPage = new LandingPage({ org_id: req.org_id });
    }
    
    if (template) landingPage.template = template;
    if (theme) landingPage.theme = theme;
    if (sections) {
        // Ensure sections have order
        landingPage.sections = sections.map((sec, i) => ({ ...sec, order: sec.order !== undefined ? sec.order : i }));
    }
    if (isPublished !== undefined) landingPage.isPublished = isPublished;

    await landingPage.save();
    
    res.status(200).json({ success: true, data: landingPage });
});
