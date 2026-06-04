require('dotenv').config();
const mongoose = require('mongoose');
const { Organization, Subscription } = require('./server/src/models');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/school_manager')
    .then(async () => {
        const orgs = await Organization.find({ name: /Test School/i });
        console.log("Orgs found:", orgs.map(o => ({ id: o._id, name: o.name })));
        
        for (let org of orgs) {
            const subs = await Subscription.find({ organization: org._id });
            console.log(`Subscriptions for ${org.name}:`, subs.length);
            console.log(subs);
        }
        process.exit(0);
    })
    .catch(console.error);
