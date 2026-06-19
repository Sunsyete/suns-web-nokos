

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const express = require('express');
const router = express.Router();
const { isAuth } = require('../middleware/auth');
const User = require('../models/User');
const Setting = require('../models/Setting');

router.get('/cs', isAuth, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    const waNumber = await Setting.get('cs_whatsapp', '6285175463174');
    const tgUsername = await Setting.get('cs_telegram', 'sunsyete');
    const csHours = await Setting.get('cs_hours', '08:00 - 22:00 WIB');
    res.render('cs/index', { title: 'Customer Service', user, waNumber, tgUsername, csHours });
  } catch (err) {
    res.redirect('/');
  }
});

module.exports = router;
