const isAuth = (req, res, next) => {
  if (req.session && req.session.userId) return next();
  return res.redirect('/login');
};

const isAdmin = (req, res, next) => {
  if (req.session && req.session.userId && req.session.role === 'admin') return next();
  return res.redirect('/');
};

const isGuest = (req, res, next) => {
  if (req.session && req.session.userId) return res.redirect('/');
  return next();
};

module.exports = { isAuth, isAdmin, isGuest };
