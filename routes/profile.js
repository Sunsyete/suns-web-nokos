

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const express = require('express');
const router = express.Router();
const { isAuth } = require('../middleware/auth');
const User = require('../models/User');
const Order = require('../models/Order');
const Deposit = require('../models/Deposit');

router.get('/profile', isAuth, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    const totalOrders = await Order.countDocuments({ userId: req.session.userId });
    const totalDeposit = await Deposit.aggregate([
      { $match: { userId: user._id, status: 'success' } },
      { $group: { _id: null, total: { $sum: '$amountReceived' } } }
    ]);
    res.render('profile/index', {
      title: 'Profil', user, totalOrders,
      totalDeposit: totalDeposit[0] ? totalDeposit[0].total : 0,
      error: null, success: null
    });
  } catch (err) {
    res.redirect('/');
  }
});

router.post('/profile/update', isAuth, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    const { email, old_password, new_password } = req.body;
    if (email) user.email = email;
    if (old_password && new_password) {
      const valid = await user.comparePassword(old_password);
      if (!valid) {
        const totalOrders = await Order.countDocuments({ userId: req.session.userId });
        return res.render('profile/index', { title: 'Profil', user, totalOrders, totalDeposit: 0, error: 'Password lama salah!', success: null });
      }
      user.password = new_password;
    }
    await user.save();
    const totalOrders = await Order.countDocuments({ userId: req.session.userId });
    res.render('profile/index', { title: 'Profil', user, totalOrders, totalDeposit: 0, error: null, success: 'Profil berhasil diperbarui!' });
  } catch (err) {
    res.redirect('/profile');
  }
});

module.exports = router;
