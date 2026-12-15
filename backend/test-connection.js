#!/usr/bin/env node

/**
 * Test MongoDB Connection
 *
 * Usage:
 *   node test-connection.js
 *
 * This will load your .env file and test the MongoDB connection
 */

require('dotenv').config();
const mongoose = require('mongoose');

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('❌ Error: MONGODB_URI not found in .env file');
  console.log('\nMake sure you have a .env file with:');
  console.log('MONGODB_URI=mongodb+srv://...');
  process.exit(1);
}

console.log('🔍 Testing MongoDB connection...');
console.log('📍 URI:', mongoUri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@')); // Hide password

mongoose.connect(mongoUri)
  .then(() => {
    console.log('✅ Successfully connected to MongoDB!');
    console.log('📊 Database:', mongoose.connection.name);
    console.log('🌍 Host:', mongoose.connection.host);

    // Close connection
    return mongoose.connection.close();
  })
  .then(() => {
    console.log('👋 Connection closed');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Connection failed:');
    console.error(err.message);
    console.log('\n🔧 Common issues:');
    console.log('  1. Check your MongoDB Atlas username and password');
    console.log('  2. Verify IP whitelist in MongoDB Atlas Network Access');
    console.log('  3. Ensure cluster is running and accessible');
    process.exit(1);
  });

// Timeout after 10 seconds
setTimeout(() => {
  console.error('❌ Connection timeout (10s)');
  process.exit(1);
}, 10000);
