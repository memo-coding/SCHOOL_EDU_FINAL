require('dotenv').config();
const { Staff } = require('./server/src/models');
console.log(Staff.collection.name);
