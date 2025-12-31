import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';

dotenv.config();

const updateAdminPassword = async () => {
  try {
    // Connect to MongoDB
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pos_db';
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');

    const email = process.env.ADMIN_EMAIL || 'admin@pos.com';
    const newPassword = process.argv[2] || process.env.ADMIN_PASSWORD || 'admin123456';

    if (!newPassword) {
      console.error('❌ Please provide a new password');
      console.log('Usage: node src/scripts/updateAdminPassword.js <new-password>');
      process.exit(1);
    }

    // Find admin user
    const admin = await User.findOne({ email, role: 'admin' });
    if (!admin) {
      console.error('❌ Admin user not found with email:', email);
      process.exit(1);
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    admin.password = hashedPassword;
    await admin.save();

    console.log('✅ Admin password updated successfully!');
    console.log('   Email:', email);
    console.log('   New Password:', newPassword);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating admin password:', error);
    process.exit(1);
  }
};

updateAdminPassword();

