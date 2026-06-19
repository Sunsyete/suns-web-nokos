

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const express = require('express');
  const router = express.Router();
  const User = require('../models/User');
  const Order = require('../models/Order');
  const Setting = require('../models/Setting');
  const Broadcast = require('../models/Broadcast');
  const rumahotp = require('../config/rumahotp');
  const axios = require('axios');
  const moment = require('moment');

  router.get('/', async (req, res) => {
    try {
      // Not logged in - show landing page
      if (!req.session.userId) {
        const siteName = await Setting.get('site_name', 'NokosApp');
        return res.render('home/landing', { title: 'Selamat Datang', siteName });
      }
      const user = await User.findById(req.session.userId);
      if (!user) {
        req.session.destroy();
        return res.redirect('/login');
      }
      const pendingOrders = await Order.find({ userId: req.session.userId, status: 'pending' }).sort({ createdAt: -1 }).limit(5);
      const siteName = await Setting.get('site_name', 'NokosApp');
      const latestBroadcast = await Broadcast.findOne({ isPinned: true }).sort({ createdAt: -1 });

      // Check server response time
      let serverMs = 0;
      try {
        const start = Date.now();
        await axios.get('https://www.rumahotp.io', { timeout: 5000 });
        serverMs = Date.now() - start;
      } catch (e) { serverMs = 999; }

      res.render('home/index', { title: 'Beranda', user, pendingOrders, serverMs, siteName, moment, latestBroadcast });
    } catch (err) {
      console.error(err);
      res.redirect('/login');
    }
  });

  module.exports = router;
  