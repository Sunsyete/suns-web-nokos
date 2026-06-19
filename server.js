/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


require('dotenv').config();
  const express = require('express');
  const session = require('express-session');
  const MongoStore = require('connect-mongo');
  const methodOverride = require('method-override');
  const path = require('path');
  const passport = require('passport');
  const connectDB = require('./config/database');
  const Setting = require('./models/Setting');
  const User = require('./models/User');
  const { setupPassport } = require('./config/passport');

  const app = express();
  connectDB().then(async () => {
    // Auto-create admin if ADMIN_SETUP env is set
    if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
      const existing = await User.findOne({ role: 'admin' });
      if (!existing) {
        try {
          const admin = new User({
            username: process.env.ADMIN_USERNAME,
            email: process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME + '@admin.local',
            password: process.env.ADMIN_PASSWORD,
            role: 'admin'
          });
          await admin.save();
          console.log('Admin user created:', admin.username);
        } catch(e) { console.log('Admin create skip:', e.message); }
      }
    }
  });

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(methodOverride('_method'));
  app.use(express.static(path.join(__dirname, 'public')));

  app.use(session({
    secret: process.env.SESSION_SECRET || 'nokos_secret',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/nokosapp' }),
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
  }));

  // Setup Passport
  setupPassport();
  app.use(passport.initialize());
  app.use(passport.session());

  // Globals middleware
  app.use(async (req, res, next) => {
    res.locals.session = req.session;
    res.locals.siteName = await Setting.get('site_name', 'NokosApp').catch(() => 'NokosApp');
    res.locals.currentPath = req.path;
    // Sync passport user to session
    if (req.user && !req.session.userId) {
      req.session.userId = req.user._id;
      req.session.username = req.user.username;
      req.session.role = req.user.role;
    }
    next();
  });

  // Routes
  app.use('/', require('./routes/auth'));
  app.use('/', require('./routes/home'));
  app.use('/', require('./routes/order'));
  app.use('/', require('./routes/deposit'));
  app.use('/', require('./routes/activity'));
  app.use('/', require('./routes/profile'));
  app.use('/', require('./routes/cs'));
  app.use('/', require('./routes/admin'));
  app.use('/', require('./routes/broadcast'));

  // Admin setup route (only works if no admin exists)
  app.get('/setup', async (req, res) => {
    const adminExists = await User.findOne({ role: 'admin' });
    if (adminExists) return res.redirect('/login');
    res.send(`<!DOCTYPE html>
  <html><head><title>Setup Admin</title>
  <style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f0f4f8;margin:0;}
  .box{background:white;padding:32px;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.1);max-width:380px;width:100%;}
  h2{margin:0 0 20px;color:#1e3a5f;}
  input{width:100%;padding:10px 14px;border:2px solid #e2e8f0;border-radius:8px;font-size:14px;margin-bottom:12px;box-sizing:border-box;}
  button{width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer;}
  </style></head><body>
  <div class="box"><h2>🔧 Setup Admin Pertama</h2>
  <form method="POST" action="/setup">
  <input type="text" name="username" placeholder="Username admin" required>
  <input type="email" name="email" placeholder="Email admin" required>
  <input type="password" name="password" placeholder="Password (min 6 karakter)" required minlength="6">
  <button type="submit">Buat Admin</button>
  </form></div></body></html>`);
  });

  app.post('/setup', async (req, res) => {
    const adminExists = await User.findOne({ role: 'admin' });
    if (adminExists) return res.redirect('/login');
    try {
      const { username, email, password } = req.body;
      const admin = new User({ username, email, password, role: 'admin' });
      await admin.save();
      req.session.userId = admin._id;
      req.session.username = admin.username;
      req.session.role = admin.role;
      res.redirect('/admin');
    } catch(e) {
      res.redirect('/setup');
    }
  });

  // 404
  app.use((req, res) => {
    res.status(404).render('404', { title: 'Halaman Tidak Ditemukan' });
  });

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
  console.log("© 2026 By Sanzxcode")
  