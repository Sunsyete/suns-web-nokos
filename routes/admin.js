

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const express = require('express');
  const router = express.Router();
  const { isAdmin } = require('../middleware/auth');
  const User = require('../models/User');
  const Order = require('../models/Order');
  const Deposit = require('../models/Deposit');
  const Setting = require('../models/Setting');
  const moment = require('moment');

  // Admin Dashboard
  router.get('/admin', isAdmin, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const totalUsers = await User.countDocuments({ role: 'user' });
      const totalOrders = await Order.countDocuments();
      const totalDepositAgg = await Deposit.aggregate([
        { $match: { status: 'success' } },
        { $group: { _id: null, total: { $sum: '$amountReceived' } } }
      ]);
      const totalDeposit = totalDepositAgg[0] ? totalDepositAgg[0].total : 0;
      const pendingOrders = await Order.countDocuments({ status: 'pending' });
      const pendingDeposits = await Deposit.countDocuments({ status: 'pending' });
      const recentOrders = await Order.find().populate('userId', 'username').sort({ createdAt: -1 }).limit(10);
      const recentUsers = await User.find({ role: 'user' }).sort({ createdAt: -1 }).limit(5);

      res.render('admin/dashboard', {
        title: 'Admin Dashboard', user,
        totalUsers, totalOrders, totalDeposit,
        pendingOrders, pendingDeposits,
        recentOrders, recentUsers, moment, success: null, error: null
      });
    } catch (err) {
      console.error('Admin dashboard error:', err);
      res.redirect('/');
    }
  });

  // Admin Settings GET
  router.get('/admin/settings', isAdmin, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const settings = {
        rumahotp_apikey: await Setting.get('rumahotp_apikey', ''),
        profit_type: await Setting.get('profit_type', 'percent'),
        profit_value: await Setting.get('profit_value', '0'),
        profit_deposit_type: await Setting.get('profit_deposit_type', 'percent'),
        profit_deposit_value: await Setting.get('profit_deposit_value', '0'),
        site_name: await Setting.get('site_name', 'NokosApp'),
        cs_whatsapp: await Setting.get('cs_whatsapp', '628123456789'),
        cs_telegram: await Setting.get('cs_telegram', 'nokosapp'),
        cs_hours: await Setting.get('cs_hours', '08:00 - 22:00 WIB'),
      };
      res.render('admin/settings', { title: 'Pengaturan', user, settings, success: req.query.success || null, error: null });
    } catch (err) {
      res.redirect('/admin');
    }
  });

  // Admin Settings POST
  router.post('/admin/settings', isAdmin, async (req, res) => {
    try {
      const keys = [
        'rumahotp_apikey','profit_type','profit_value',
        'profit_deposit_type','profit_deposit_value',
        'site_name','cs_whatsapp','cs_telegram','cs_hours'
      ];
      for (const key of keys) {
        if (req.body[key] !== undefined) await Setting.set(key, req.body[key]);
      }
      res.redirect('/admin/settings?success=1');
    } catch (err) {
      res.redirect('/admin/settings');
    }
  });

  // Admin Users List
  router.get('/admin/users', isAdmin, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const page = parseInt(req.query.page) || 1;
      const search = req.query.search || '';
      const query = search
        ? { $or: [{ username: new RegExp(search,'i') }, { email: new RegExp(search,'i') }] }
        : {};
      const total = await User.countDocuments(query);
      const users = await User.find(query).sort({ createdAt: -1 }).skip((page-1)*20).limit(20);
      res.render('admin/users', {
        title: 'Kelola User', user, users, total, page, search, moment,
        totalPages: Math.ceil(total/20)
      });
    } catch (err) {
      res.redirect('/admin');
    }
  });

  // Admin User Balance
  router.post('/admin/users/:id/balance', isAdmin, async (req, res) => {
    try {
      const { amount, type } = req.body;
      const target = await User.findById(req.params.id);
      if (!target) return res.json({ success: false });
      const val = parseInt(amount);
      if (type === 'add') target.balance += val;
      else if (type === 'subtract') target.balance = Math.max(0, target.balance - val);
      else target.balance = val;
      await target.save();
      res.json({ success: true, balance: target.balance });
    } catch (err) {
      res.json({ success: false });
    }
  });

  // Admin Toggle User Active
  router.post('/admin/users/:id/toggle', isAdmin, async (req, res) => {
    try {
      const target = await User.findById(req.params.id);
      if (!target) return res.json({ success: false });
      target.isActive = !target.isActive;
      await target.save();
      res.json({ success: true, isActive: target.isActive });
    } catch (err) {
      res.json({ success: false });
    }
  });

  // Admin Orders List
  router.get('/admin/orders', isAdmin, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const page = parseInt(req.query.page) || 1;
      const status = req.query.status || '';
      const query = status ? { status } : {};
      const total = await Order.countDocuments(query);
      const orders = await Order.find(query).populate('userId','username').sort({ createdAt: -1 }).skip((page-1)*20).limit(20);
      res.render('admin/orders', {
        title: 'Semua Order', user, orders, total, page, status, moment,
        totalPages: Math.ceil(total/20)
      });
    } catch (err) {
      res.redirect('/admin');
    }
  });

  // Admin Deposits List
  router.get('/admin/deposits', isAdmin, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const page = parseInt(req.query.page) || 1;
      const status = req.query.status || '';
      const query = status ? { status } : {};
      const total = await Deposit.countDocuments(query);
      const deposits = await Deposit.find(query).populate('userId','username').sort({ createdAt: -1 }).skip((page-1)*20).limit(20);
      res.render('admin/deposits', {
        title: 'Semua Deposit', user, deposits, total, page, status, moment,
        totalPages: Math.ceil(total/20)
      });
    } catch (err) {
      res.redirect('/admin');
    }
  });

  module.exports = router;
  