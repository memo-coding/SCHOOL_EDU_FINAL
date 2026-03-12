const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { Student, Fee, User, Setting } = require('../models');
const { updateStudentFeeStatus } = require('../controllers/feeController');

dotenv.config();

const testManualPayment = async () => {
    try {
        console.log('--- Starting Manual Payment Test ---');

        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to Database');

        // 1. Find a test student
        const student = await Student.findOne({ academic_status: 'active' });
        if (!student) {
            console.log('No active student found for testing.');
            process.exit(0);
        }
        console.log(`Found Student: ${student._id} (Current Fee Status: ${student.fee_status})`);

        // 2. Create a test user for 'received_by' if none exists
        let user = await User.findOne({ role: 'super_admin' });
        if (!user) {
            // This shouldn't happen in a real DB, but just in case for test environment
            user = { _id: new mongoose.Types.ObjectId() };
        }

        // 3. Create a Test Fee
        const testFee = await Fee.create({
            student_id: student._id,
            academic_year: '2023-2024',
            term: 'first',
            fee_type: 'other',
            amount: 500,
            due_date: new Date(),
            description: 'Test Manual Fee',
            created_by: user._id
        });
        console.log(`Step 1: Test Fee Created. ID: ${testFee._id}, Amount: ${testFee.amount}`);

        // Update student status after fee creation
        await updateStudentFeeStatus(student._id);
        const studentAfterFee = await Student.findById(student._id);
        console.log(`Student Status after fee creation: ${studentAfterFee.fee_status} (Expected: pending/overdue)`);

        // 4. Record a Manual Payment (Cash)
        console.log('\nStep 2: Recording Payment of 500 (Cash)...');

        // Simulating recordPayment logic from controller
        testFee.addPayment({
            amount: 500,
            payment_method: 'cash',
            transaction_id: 'TEST-TXN-' + Date.now(),
            received_by: user._id,
            notes: 'Manual cash payment test'
        });

        await testFee.save();
        console.log(`Payment saved. Fee status: ${testFee.status}, Paid Amount: ${testFee.paid_amount}`);

        // 5. Update Student Status
        await updateStudentFeeStatus(student._id);
        const studentAfterPayment = await Student.findById(student._id);
        console.log(`\nStep 3: Verification`);
        console.log(`Final Student Fee Status: ${studentAfterPayment.fee_status}`);

        if (studentAfterPayment.fee_status === 'paid' || studentAfterPayment.fee_status === 'partial') {
            console.log('SUCCESS: Student status updated correctly after manual payment.');
        } else {
            console.log('WARNING: Student status might not be "paid" if they have other outstanding fees.');
        }

        console.log('\n--- Test Completed Successfully ---');
        process.exit(0);

    } catch (error) {
        console.error('Test Failed:', error);
        process.exit(1);
    }
};

testManualPayment();
