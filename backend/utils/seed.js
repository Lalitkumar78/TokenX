// Run with: npm run seed
// Populates a demo branch, two counters, an admin, and a staff user.
require('dotenv').config();
const connectDB = require('../config/db');
const Branch = require('../models/Branch');
const Counter = require('../models/Counter');
const User = require('../models/User');

const seed = async () => {
  await connectDB();

  console.log('Clearing existing demo data...');
  await Promise.all([Branch.deleteMany({}), Counter.deleteMany({}), User.deleteMany({})]);

  console.log('Creating demo branch...');
  const branch = await Branch.create({
    name: 'City Care Hospital - Main Branch',
    type: 'hospital',
    address: '12 MG Road',
    city: 'Indore',
    contactNumber: '+91-9876543210',
    avgServiceTimeMinutes: 12,
  });

  console.log('Creating demo counters...');
  const counter1 = await Counter.create({
    branch: branch._id,
    name: 'Counter 1',
    serviceType: 'General Checkup',
    avgServiceTimeMinutes: 10,
  });
  const counter2 = await Counter.create({
    branch: branch._id,
    name: 'Counter 2',
    serviceType: 'Blood Test',
    avgServiceTimeMinutes: 8,
  });

  console.log('Creating admin user...');
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@tokenx.com',
    phone: '+91-9000000001',
    password: 'Admin@123',
    role: 'admin',
  });

  console.log('Creating staff user...');
  const staff = await User.create({
    name: 'Staff User',
    email: 'staff@tokenx.com',
    phone: '+91-9000000002',
    password: 'Staff@123',
    role: 'staff',
    branch: branch._id,
    counter: counter1._id,
  });

  counter1.assignedStaff = staff._id;
  await counter1.save();

  console.log('\nSeed complete!');
  console.log(`Branch ID:    ${branch._id}`);
  console.log(`Counter 1 ID: ${counter1._id} (assigned to staff)`);
  console.log(`Counter 2 ID: ${counter2._id}`);
  console.log(`Admin login:  admin@tokenx.com / Admin@123`);
  console.log(`Staff login:  staff@tokenx.com / Staff@123`);

  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
