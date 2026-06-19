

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
  const Setting = require('../models/Setting');
  const rumahotp = require('../config/rumahotp');
  const moment = require('moment');

  // Helper: apply profit markup to pricelist
  async function applyMarkup(pricelist) {
    const profitType = await Setting.get('profit_type', 'percent');
    const profitValue = parseFloat(await Setting.get('profit_value', '0')) || 0;
    return pricelist.map(p => {
      let finalPrice = p.price;
      if (profitType === 'percent') {
        finalPrice = Math.ceil(p.price * (1 + profitValue / 100));
      } else {
        finalPrice = p.price + profitValue;
      }
      return { ...p, finalPrice, finalPriceFormatted: `Rp${finalPrice.toLocaleString('id-ID')}` };
    });
  }

  // Helper: auto-cancel expired pending order (> 5 menit tanpa OTP)
  async function autoCancel(order) {
    if (!['pending','waiting','expiring'].includes(order.status)) return false;
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    if (order.createdAt < fiveMinAgo && !order.otpCode) {
      try {
        await rumahotp.setOrderStatus(order.orderId, 'cancel');
      } catch(e) {}
      order.status = 'canceled';
      order.updatedAt = new Date();
      await order.save();
      // Refund saldo
      try {
        const u = await User.findById(order.userId);
        if (u) { u.balance += order.price; await u.save(); }
      } catch(e) {}
      return true;
    }
    return false;
  }

  // ---- Services ----
  router.get('/order', isAuth, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      let services = [];
      try {
        const result = await rumahotp.getServices();
        if (result.success) services = result.data;
      } catch (e) {}
      res.render('order/services', { title: 'Beli Nomor Virtual', user, services });
    } catch (err) {
      res.redirect('/');
    }
  });

  // ---- Countries ----
  router.get('/order/countries/:serviceCode', isAuth, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const { serviceCode } = req.params;
      const serviceName = req.query.name || 'Service';
      const serviceImg = req.query.img || '';
      let countries = [];
      try {
        const result = await rumahotp.getCountries(serviceCode);
        if (result.success) countries = result.data;
      } catch (e) {}

      const profitType = await Setting.get('profit_type', 'percent');
      const profitValue = parseFloat(await Setting.get('profit_value', '0')) || 0;

      // Store pricelist in session (keyed by number_id) to avoid 414 URL-too-large error
      if (!req.session.pricelistCache) req.session.pricelistCache = {};

      countries = countries.map(c => {
        const pricelist = (c.pricelist || [])
          // Filter: hanya tampilkan server dengan stok >= 10
          .filter(p => p.stock === undefined || p.stock === null || Number(p.stock) >= 10)
          .map(p => {
            let finalPrice = p.price;
            if (profitType === 'percent') {
              finalPrice = Math.ceil(p.price * (1 + profitValue / 100));
            } else {
              finalPrice = p.price + profitValue;
            }
            return { ...p, finalPrice, finalPriceFormatted: `Rp${finalPrice.toLocaleString('id-ID')}` };
          });
        // Cache in session
        req.session.pricelistCache[String(c.number_id)] = pricelist;
        const minPrice = pricelist.length ? Math.min(...pricelist.map(p => p.finalPrice)) : 0;
        return { ...c, pricelist, minPrice, minPriceFormatted: `Rp${minPrice.toLocaleString('id-ID')}` };
      });

      const sort = req.query.sort || '';
      if (sort === 'price') countries.sort((a, b) => a.minPrice - b.minPrice);
      else if (sort === 'rate') countries.sort((a, b) => b.minPrice - a.minPrice);

      res.render('order/countries', { title: serviceName, user, countries, serviceCode, serviceName, serviceImg, sort });
    } catch (err) {
      res.redirect('/order');
    }
  });

  // ---- Servers → Operator selection (pricelist from session, NOT from URL) ----
  router.get('/order/servers/:serviceCode/:numberId', isAuth, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const { serviceCode, numberId } = req.params;
      const { country, serviceName, serviceImg, countryFlag, providerId } = req.query;

      // Get pricelist from session cache (stored when countries were fetched)
      let pricelist = [];
      if (req.session.pricelistCache && req.session.pricelistCache[String(numberId)]) {
        pricelist = req.session.pricelistCache[String(numberId)];
      } else {
        // Fallback: re-fetch from API and apply markup
        try {
          const result = await rumahotp.getCountries(serviceCode);
          if (result.success) {
            const countryData = result.data.find(c => String(c.number_id) === String(numberId));
            if (countryData) pricelist = await applyMarkup(countryData.pricelist || []);
          }
        } catch(e) {}
      }

      // Find the specific server the user already selected (by providerId from URL)
      let selectedServer = null;
      if (providerId) {
        selectedServer = pricelist.find(p => String(p.provider_id) === String(providerId)) || null;
      }
      // Fallback: use first available server with sufficient stock
      if (!selectedServer) {
        const filtered = pricelist.filter(p => p.stock === undefined || p.stock === null || Number(p.stock) >= 1);
        selectedServer = filtered[0] || pricelist[0] || null;
      }

      res.render('order/servers', {
        title: 'Pilih Operator', user, selectedServer,
        serviceCode, numberId, country, serviceName, serviceImg, countryFlag
      });
    } catch (err) {
      res.redirect('/order');
    }
  });

  // ---- Create Order (POST) ----
  router.post('/order/create', isAuth, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const { numberId, providerId, operatorId, serviceName, serviceCode, serviceImg, country, countryFlag, price } = req.body;

      const orderPrice = parseInt(price) || 0;
      if (orderPrice <= 0) return res.json({ success: false, message: 'Harga tidak valid' });
      if (user.balance < orderPrice) {
        return res.json({ success: false, message: 'Saldo tidak cukup! Silakan deposit terlebih dahulu.' });
      }

      const result = await rumahotp.createOrder(numberId, providerId, operatorId);
      if (!result.success) {
        // Format error rumahotp: { success: false, error: { message: "..." } }
        const errMsg = (result.error && result.error.message)
          || result.message
          || 'Gagal membuat order. Coba lagi.';
        return res.json({ success: false, message: errMsg });
      }

      const data = result.data;
      user.balance -= orderPrice;
      user.totalOrders = (user.totalOrders || 0) + 1;
      await user.save();

      const order = new Order({
        userId: user._id,
        orderId: data.order_id,
        service: data.service || serviceName,
        serviceCode: parseInt(serviceCode),
        serviceImg,
        country: data.country || country,
        countryFlag,
        operator: data.operator || 'any',
        phoneNumber: data.phone_number || '',
        price: orderPrice,
        priceFormatted: `Rp${orderPrice.toLocaleString('id-ID')}`,
        status: 'pending',
        providerId: String(providerId),
        numberId: parseInt(numberId),
        operatorId: parseInt(operatorId),
        expiredAt: data.expired_at ? new Date(data.expired_at) : new Date(Date.now() + 20 * 60000)
      });
      await order.save();

      res.json({ success: true, orderId: data.order_id, redirect: `/order/detail/${data.order_id}` });
    } catch (err) {
      console.error('Create order error:', err);
      res.json({ success: false, message: 'Terjadi kesalahan server: ' + err.message });
    }
  });

  // ---- Order Detail (with auto-cancel check) ----
  router.get('/order/detail/:orderId', isAuth, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const order = await Order.findOne({ orderId: req.params.orderId, userId: req.session.userId });
      if (!order) return res.redirect('/activity');

      // Auto-cancel if > 5 menit tanpa OTP
      const cancelled = await autoCancel(order);
      if (cancelled) {
        // Reload fresh user (balance updated)
        const freshUser = await User.findById(req.session.userId);
        return res.render('order/detail', { title: 'Order Dibatalkan', user: freshUser, order, moment });
      }

      // Refresh status from API (if still active)
      if (['pending','waiting','expiring','received'].includes(order.status)) {
        try {
          const result = await rumahotp.getOrderStatus(order.orderId);
          if (result.success && result.data) {
            order.status = result.data.status || order.status;
            order.otpCode = result.data.otp_code || order.otpCode;
            order.otpMsg = result.data.otp_msg || order.otpMsg;
            order.phoneNumber = result.data.phone_number || order.phoneNumber;
            order.updatedAt = new Date();
            await order.save();
          }
        } catch (e) {}
      }

      res.render('order/detail', { title: 'Detail Order', user, order, moment });
    } catch (err) {
      res.redirect('/activity');
    }
  });

  // ---- Cancel Order ----
  router.post('/order/cancel/:orderId', isAuth, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const order = await Order.findOne({ orderId: req.params.orderId, userId: req.session.userId });
      if (!order) return res.json({ success: false, message: 'Order tidak ditemukan' });
      if (!['pending', 'expiring'].includes(order.status)) {
        return res.json({ success: false, message: 'Order tidak bisa dibatalkan (status: ' + order.status + ')' });
      }
      try { await rumahotp.setOrderStatus(order.orderId, 'cancel'); } catch(e) {}
      order.status = 'canceled';
      order.updatedAt = new Date();
      await order.save();
      user.balance += order.price;
      await user.save();
      res.json({ success: true, message: 'Order dibatalkan, saldo Rp' + order.price.toLocaleString('id-ID') + ' dikembalikan' });
    } catch (err) {
      res.json({ success: false, message: 'Terjadi kesalahan' });
    }
  });

  // ---- Check Status (AJAX polling + auto-cancel) ----
  router.get('/order/status/:orderId', isAuth, async (req, res) => {
    try {
      const order = await Order.findOne({ orderId: req.params.orderId, userId: req.session.userId });
      if (!order) return res.json({ success: false, message: 'Order tidak ditemukan' });

      // Auto-cancel jika > 5 menit tanpa OTP
      const cancelled = await autoCancel(order);
      if (cancelled) {
        return res.json({ success: true, autoCancelled: true, status: 'canceled', message: 'Order otomatis dibatalkan (5 menit tanpa OTP), saldo dikembalikan' });
      }

      // Fetch live status from API
      try {
        const result = await rumahotp.getOrderStatus(order.orderId);
        if (result.success && result.data) {
          order.status = result.data.status || order.status;
          order.otpCode = result.data.otp_code || order.otpCode;
          order.otpMsg = result.data.otp_msg || order.otpMsg;
          order.phoneNumber = result.data.phone_number || order.phoneNumber;
          order.updatedAt = new Date();
          await order.save();
          return res.json({ success: true, status: order.status, otpCode: order.otpCode, otpMsg: order.otpMsg, phoneNumber: order.phoneNumber });
        }
      } catch(e) {}

      res.json({ success: true, status: order.status, otpCode: order.otpCode, otpMsg: order.otpMsg });
    } catch (err) {
      res.json({ success: false });
    }
  });

  
  // ---- Fetch Operators (AJAX, called when server is selected) ----
  router.get('/order/operators', isAuth, async (req, res) => {
    try {
      const { country, providerId } = req.query;
      if (!country || !providerId) return res.json({ success: false, data: [] });
      const result = await rumahotp.getOperators(country, providerId);
      if (result.success) return res.json({ success: true, data: result.data });
      res.json({ success: false, data: [] });
    } catch (e) {
      res.json({ success: false, data: [] });
    }
  });

  module.exports = router;
  