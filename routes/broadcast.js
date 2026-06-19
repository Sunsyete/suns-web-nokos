

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const express = require('express');
  const router = express.Router();
  const { isAuth, isAdmin } = require('../middleware/auth');
  const Broadcast = require('../models/Broadcast');
  const User = require('../models/User');
  const moment = require('moment');

  // User: view broadcasts
  router.get('/broadcast', isAuth, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const broadcasts = await Broadcast.find().sort({ isPinned: -1, createdAt: -1 }).limit(50);
      res.render('broadcast/index', { title: 'Pengumuman', broadcasts, moment, userId: req.session.userId, user });
    } catch (err) {
      res.redirect('/');
    }
  });

  // User: react with emoji
  router.post('/broadcast/:id/react', isAuth, async (req, res) => {
    try {
      const { emoji } = req.body;
      const allowed = ['👍','❤️','🔥','😮','😂','🎉'];
      if (!allowed.includes(emoji)) return res.json({ success: false });
      const bc = await Broadcast.findById(req.params.id);
      if (!bc) return res.json({ success: false });
      const idx = bc.reactions.findIndex(r => r.userId.toString() === req.session.userId.toString() && r.emoji === emoji);
      if (idx > -1) {
        bc.reactions.splice(idx, 1);
      } else {
        const oldIdx = bc.reactions.findIndex(r => r.userId.toString() === req.session.userId.toString());
        if (oldIdx > -1) bc.reactions.splice(oldIdx, 1);
        bc.reactions.push({ userId: req.session.userId, emoji });
      }
      await bc.save();
      const summary = {};
      bc.reactions.forEach(r => { summary[r.emoji] = (summary[r.emoji] || 0) + 1; });
      res.json({ success: true, reactions: summary });
    } catch (err) {
      res.json({ success: false });
    }
  });

  // User: reply to broadcast
  router.post('/broadcast/:id/reply', isAuth, async (req, res) => {
    try {
      const { text } = req.body;
      if (!text || text.trim().length < 1) return res.json({ success: false, message: 'Pesan tidak boleh kosong' });
      const bc = await Broadcast.findById(req.params.id);
      if (!bc) return res.json({ success: false });
      bc.replies.push({ userId: req.session.userId, username: req.session.username, text: text.trim().slice(0, 500) });
      await bc.save();
      const reply = bc.replies[bc.replies.length - 1];
      res.json({ success: true, reply: { username: reply.username, text: reply.text, time: moment(reply.createdAt).fromNow() } });
    } catch (err) {
      res.json({ success: false });
    }
  });

  // Admin: create broadcast
  router.post('/admin/broadcast/create', isAdmin, async (req, res) => {
    try {
      const { title, content, type, isPinned } = req.body;
      const bc = new Broadcast({ title, content, type: type || 'info', isPinned: !!isPinned });
      await bc.save();
      res.redirect('/admin/broadcast');
    } catch (err) {
      res.redirect('/admin/broadcast');
    }
  });

  // Admin: delete broadcast
  router.post('/admin/broadcast/:id/delete', isAdmin, async (req, res) => {
    try {
      await Broadcast.findByIdAndDelete(req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.json({ success: false });
    }
  });

  // Admin: toggle pin
  router.post('/admin/broadcast/:id/pin', isAdmin, async (req, res) => {
    try {
      const bc = await Broadcast.findById(req.params.id);
      if (!bc) return res.json({ success: false });
      bc.isPinned = !bc.isPinned;
      await bc.save();
      res.json({ success: true, isPinned: bc.isPinned });
    } catch (err) {
      res.json({ success: false });
    }
  });

  // Admin: view broadcasts
  router.get('/admin/broadcast', isAdmin, async (req, res) => {
    try {
      const user = await User.findById(req.session.userId);
      const broadcasts = await Broadcast.find().sort({ isPinned: -1, createdAt: -1 });
      res.render('admin/broadcast', { title: 'Kelola Broadcast', user, broadcasts, moment });
    } catch (err) {
      res.redirect('/admin');
    }
  });

  module.exports = router;
  