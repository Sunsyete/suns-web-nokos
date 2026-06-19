

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const mongoose = require('mongoose');

const depositSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  depositId: { type: String, required: true, unique: true },
  method: { type: String, default: 'qris' },
  amount: { type: Number, required: true },
  amountReceived: { type: Number, default: 0 },
  fee: { type: Number, default: 0 },
  status: { type: String, enum: ['pending', 'success', 'cancel'], default: 'pending' },
  qrString: { type: String, default: '' },
  qrImage: { type: String, default: '' },
  brand: {
    name: { type: String, default: '' },
    icon: { type: String, default: '' }
  },
  createdAt: { type: Date, default: Date.now },
  expiredAt: { type: Date },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Deposit', depositSchema);
