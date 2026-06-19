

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
const moment = require('moment');

router.get('/activity', isAuth, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    const tab = req.query.tab || 'orders';
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    let orders = [], deposits = [], totalOrders = 0, totalDeposits = 0;
    if (tab === 'orders') {
      totalOrders = await Order.countDocuments({ userId: req.session.userId });
      orders = await Order.find({ userId: req.session.userId }).sort({ createdAt: -1 }).skip(skip).limit(limit);
    } else {
      totalDeposits = await Deposit.countDocuments({ userId: req.session.userId });
      deposits = await Deposit.find({ userId: req.session.userId }).sort({ createdAt: -1 }).skip(skip).limit(limit);
    }

    res.render('activity/index', {
      title: 'Riwayat Aktivitas', user, tab, orders, deposits,
      totalPages: Math.ceil((tab === 'orders' ? totalOrders : totalDeposits) / limit),
      currentPage: page, moment
    });
  } catch (err) {
    res.redirect('/');
  }
});

module.exports = router;
