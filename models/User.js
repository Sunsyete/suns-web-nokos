

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const mongoose = require('mongoose');
  const bcrypt = require('bcryptjs');

  const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    balance: { type: Number, default: 0 },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    isActive: { type: Boolean, default: true },
    avatar: { type: String, default: '' },
    githubId: { type: String, default: '' },
    googleId: { type: String, default: '' },
    totalOrders: { type: Number, default: 0 },
    totalDeposit: { type: Number, default: 0 },
    lastLogin: { type: Date },
    createdAt: { type: Date, default: Date.now }
  });

  userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    if (this.password.startsWith('oauth_')) return next(); // skip hashing oauth placeholder
    this.password = await bcrypt.hash(this.password, 10);
    next();
  });

  userSchema.methods.comparePassword = async function(password) {
    if (this.password.startsWith('oauth_')) return false;
    return bcrypt.compare(password, this.password);
  };

  module.exports = mongoose.model('User', userSchema);
  