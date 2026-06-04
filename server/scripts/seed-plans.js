/**
 * Seed Subscription Plans
 * Run: node scripts/seed-plans.js
 * 
 * This will create or update the 4 default subscription tiers.
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

const subscriptionPlanSchema = new mongoose.Schema({
    name:         { type: String, required: true, unique: true, enum: ['free', 'basic', 'premium', 'unlimited'] },
    label:        { type: String, required: true },
    price:        { type: Number, required: true, default: 0 },
    duration_days:{ type: Number, default: 30 },
    max_students: { type: Number, default: 50 },
    max_classes:  { type: Number, default: 3 },
    max_products: { type: Number, default: 5 },
    features:     [{ type: String }],
    is_active:    { type: Boolean, default: true }
}, { timestamps: true });

const SubscriptionPlan = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);

const DEFAULT_PLANS = [
    {
        name: 'free',
        label: 'Free',
        price: 0,
        duration_days: 36500, // ~100 years (permanent)
        max_students: 30,
        max_classes: 2,
        max_products: 3,
        features: ['Up to 30 students', '2 classes', 'Basic reports', 'Email support'],
        is_active: true,
    },
    {
        name: 'basic',
        label: 'Basic',
        price: 99,
        duration_days: 30,
        max_students: 150,
        max_classes: 10,
        max_products: 20,
        features: ['Up to 150 students', '10 classes', 'Advanced reports', 'Attendance tracking', 'Priority support'],
        is_active: true,
    },
    {
        name: 'premium',
        label: 'Premium',
        price: 249,
        duration_days: 30,
        max_students: 500,
        max_classes: 30,
        max_products: 100,
        features: ['Up to 500 students', '30 classes', 'Full analytics', 'Staff management', 'Parent portal', 'SMS notifications', 'Priority support'],
        is_active: true,
    },
    {
        name: 'unlimited',
        label: 'Unlimited',
        price: 499,
        duration_days: 30,
        max_students: 999999,
        max_classes: 999999,
        max_products: 999999,
        features: ['Unlimited students', 'Unlimited classes', 'Custom branding', 'API access', 'Dedicated account manager', 'SLA guarantee', 'Custom integrations'],
        is_active: true,
    },
];

async function seed() {
    try {
        if (!MONGO_URI) {
            console.error('❌ MONGODB_URI or MONGO_URI not found in .env');
            process.exit(1);
        }

        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected!\n');

        for (const planData of DEFAULT_PLANS) {
            const existing = await SubscriptionPlan.findOne({ name: planData.name });
            if (existing) {
                await SubscriptionPlan.findByIdAndUpdate(existing._id, planData);
                console.log(`🔄 Updated: ${planData.label} (${planData.name}) — $${planData.price}`);
            } else {
                await SubscriptionPlan.create(planData);
                console.log(`✨ Created: ${planData.label} (${planData.name}) — $${planData.price}`);
            }
        }

        console.log('\n🎉 All plans seeded successfully!\n');
        process.exit(0);
    } catch (err) {
        console.error('❌ Seed failed:', err.message);
        process.exit(1);
    }
}

seed();
