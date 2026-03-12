const mongoose = require('mongoose');
const User = require('./src/models/User');
const Organization = require('./src/models/Organization');
require('dotenv').config({ path: './.env' });

async function fixPlan() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ email: 'superadmin@school.com' });
    if (!user) {
      console.log('User not found');
      return;
    }
    console.log('User found:', user._id, user.org_id);

    if (user.org_id) {
      const org = await Organization.findById(user.org_id);
      if (!org) {
        console.log('Organization not found');
        return;
      }

      org.subscription_plan = 'unlimited';

      await org.save();
      console.log('Organization updated to unlimited plan successfully.');
    } else {
      console.log('User has no organization assigned');
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

fixPlan();
