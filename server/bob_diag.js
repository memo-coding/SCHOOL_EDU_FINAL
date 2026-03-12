const mongoose = require('mongoose');
const { Student, User, StudentSubject } = require('./src/models');
require('dotenv').config({ path: './.env' });

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ email: 'bob@student.com' });
    if (!user) {
      console.log('User NOT found');
      return;
    }
    const student = await Student.findOne({ user_id: user._id });
    if (!student) {
      console.log('Student NOT found');
      return;
    }
    
    const enrollments = await StudentSubject.find({ student_id: student._id });
    
    const data = {
      user_id: user._id,
      email: user.email,
      org_id: user.org_id,
      student_id: student._id,
      student_code: student.student_code,
      class_id: student.class_id,
      enrollments: enrollments.map(e => ({
        id: e._id,
        class_subject_id: e.class_subject_id,
        status: e.status
      }))
    };
    
    console.log('DATA_START');
    console.log(JSON.stringify(data, null, 2));
    console.log('DATA_END');
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
run();
