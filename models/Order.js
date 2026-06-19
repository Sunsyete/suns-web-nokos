

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderId: { type: String, required: true, unique: true },
  service: { type: String, required: true },
  serviceCode: { type: Number },
  serviceImg: { type: String, default: '' },
  country: { type: String, required: true },
  countryFlag: { type: String, default: '' },
  operator: { type: String, default: 'any' },
  phoneNumber: { type: String, default: '' },
  price: { type: Number, required: true },
  priceFormatted: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'received', 'completed', 'canceled', 'expiring'], default: 'pending' },
  otpCode: { type: String, default: '' },
  otpMsg: { type: String, default: '' },
  providerId: { type: String, default: '' },
  serverId: { type: Number, default: 0 },
  numberId: { type: Number, default: 0 },
  operatorId: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  expiredAt: { type: Date },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
