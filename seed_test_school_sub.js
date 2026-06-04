require('dotenv').config();
const mongoose = require('mongoose');
const { Organization, Subscription, SubscriptionPlan } = require('./server/src/models');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/school_manager')
    .then(async () => {
        const org = await Organization.findOne({ name: /Test School/i });
        if (!org) {
            console.log("Test School not found");
            process.exit(0);
        }
        
        let plan = await SubscriptionPlan.findOne({ name: 'premium' });
        if (!plan) plan = await SubscriptionPlan.findOne();
        
        const existingSub = await Subscription.findOne({ organization: org._id });
        if (!existingSub) {
            await Subscription.create({
                organization: org._id,
                plan: plan._id,
                plan_name: plan.name || 'premium',
                price: plan.price || 5000,
                start_date: new Date(),
                end_date: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
                status: 'active',
                payment_method: 'free'
            });
            console.log("Created active subscription for Test School");
        } else {
            console.log("Test School already has a subscription:", existingSub._id);
        }
        
        process.exit(0);
    })
    .catch(console.error);
