require('dotenv').config();
const mongoose = require('mongoose');
const Message = require('./src/models/Message');

async function test() {
  await mongoose.connect(process.env.MONGODB_URI);
  const msgs = await Message.find().sort({ createdAt: -1 }).limit(10);
  console.log(JSON.stringify(msgs, null, 2));
  process.exit(0);
}
test();
