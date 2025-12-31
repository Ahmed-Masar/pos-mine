import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';

dotenv.config();

const createAdmin = async () => {
  try {
    // Connect to MongoDB
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pos_db';
    
    // Validate MongoDB URI
    if (!mongoURI || !mongoURI.startsWith('mongodb://') && !mongoURI.startsWith('mongodb+srv://')) {
      console.error('❌ Invalid MONGODB_URI format');
      console.error('   Expected format: mongodb://localhost:27017/database_name');
      console.error('   Or: mongodb+srv://username:password@cluster.mongodb.net/database_name');
      console.error('   Current value:', mongoURI);
      process.exit(1);
    }

    // Extract database name for validation
    const dbNameMatch = mongoURI.match(/\/([^/?]+)(\?|$)/);
    if (dbNameMatch && dbNameMatch[1].includes('/')) {
      console.error('❌ Invalid database name in MONGODB_URI');
      console.error('   Database name cannot contain "/" character');
      console.error('   Current URI:', mongoURI);
      console.error('   Please check your .env file and fix MONGODB_URI');
      process.exit(1);
    }

    console.log('🔌 Connecting to MongoDB...');
    console.log('   URI:', mongoURI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')); // Hide credentials
    
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');

    // Admin credentials (يمكن تغييرها)
    const adminData = {
      email: process.env.ADMIN_EMAIL || 'admin@pos.com',
      name: process.env.ADMIN_NAME || 'Admin User',
      password: process.env.ADMIN_PASSWORD || 'admin123456',
      role: 'admin',
    };

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminData.email });
    if (existingAdmin) {
      console.log('⚠️  Admin user already exists with email:', adminData.email);
      console.log('   If you want to update the password, delete the user first or use update script.');
      process.exit(0);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminData.password, 10);

    // Create admin user
    const admin = new User({
      email: adminData.email,
      name: adminData.name,
      password: hashedPassword,
      role: 'admin',
    });

    await admin.save();

    console.log('✅ Admin user created successfully!');
    console.log('\n📋 Admin Details:');
    console.log('   Email:', adminData.email);
    console.log('   Name:', adminData.name);
    console.log('   Password:', adminData.password);
    console.log('   Role: admin');
    console.log('\n⚠️  Please change the password after first login!');
    
    // Close connection
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error creating admin:');
    
    if (error.code === 73 || error.codeName === 'InvalidNamespace') {
      console.error('   Invalid database name in MONGODB_URI');
      console.error('   Database name cannot contain "/" or special characters');
      console.error('   Example of valid URI: mongodb://localhost:27017/pos_db');
      console.error('   Example of invalid URI: mongodb://localhost:27017/pos/hasan');
      console.error('\n   Please check your .env file and update MONGODB_URI');
    } else if (error.name === 'MongoServerError') {
      console.error('   MongoDB Error:', error.message);
      console.error('   Code:', error.code, error.codeName);
    } else if (error.message) {
      console.error('   Error:', error.message);
    } else {
      console.error('   Full error:', error);
    }
    
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
};

createAdmin();

