const mongoose = require('mongoose');
const { User, Student, Product, Class, Organization } = require('./server/src/models');
require('dotenv').config({ path: './server/.env' });

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ email: "alice@student.com" });
    if (!user) {
        console.log("No user found");
        process.exit();
    }
    console.log("User:", user.email, user.org_id);
    
    const student = await Student.findOne({ user_id: user._id });
    console.log("Student:", student ? student._id : null, "Class ID:", student ? student.class_id : null);
    
    if (student && student.class_id) {
        const cls = await Class.findById(student.class_id);
        console.log("Class Grade:", cls ? cls.grade : "No class found");
    }

    const products = await Product.find({ org_id: user.org_id });
    console.log("Products count:", products.length);
    for (let p of products) {
        console.log(`- ${p.name}: active=${p.is_active}, grade=${p.grade} (type: ${typeof p.grade})`);
    }

    process.exit();
}
check();
