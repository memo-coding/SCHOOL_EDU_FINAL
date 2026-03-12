require('dotenv').config();
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('./src/models/User');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOne({role: 'super_admin'});
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  
  const url = `http://localhost:5001/api/download/view/chat/1772190227889-393271784.png?token=${token}`;
  console.log('Testing URL:', url);
  
  try {
      const fetch = require('node-fetch'); // or axios
      // fallback to http if fetch not available
  } catch(e) {}
  
  const http = require('http');
  http.get(url, (res) => {
      console.log('STATUS:', res.statusCode);
      console.log('HEADERS:', res.headers);
      if (res.statusCode !== 200) {
          res.on('data', d => process.stdout.write(d));
      }
      process.exit(0);
  });
}
run();
