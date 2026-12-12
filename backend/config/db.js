const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('MONGODB_URI not set — running in in-memory fallback mode.');
    return false;
  }
  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected successfully.');
    return true;
  } catch (error) {
    console.warn('MongoDB unavailable, using in-memory store:', error.message);
    return false;
  }
};

module.exports = connectDB;
