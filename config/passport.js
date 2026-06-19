

/* 

       © 2026 By Sanzxcode
       
 ingin membeli versi no enc bebas rename? bisa hubungi kontak di bawah ini
 
    https://wa.me/62882008083354

*/


const passport = require('passport');
  const GitHubStrategy = require('passport-github2').Strategy;
  const GoogleStrategy = require('passport-google-oauth20').Strategy;
  const User = require('../models/User');

  const setupPassport = () => {
    passport.serializeUser((user, done) => done(null, user._id));
    passport.deserializeUser(async (id, done) => {
      try { done(null, await User.findById(id)); } catch(e) { done(e); }
    });

    // GitHub Strategy
    if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
      passport.use(new GitHubStrategy({
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: (process.env.SITE_URL) + '/auth/github/callback',
        scope: ['user:email']
      }, async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ githubId: profile.id });
          if (!user) {
            const email = (profile.emails && profile.emails[0]) ? profile.emails[0].value : profile.id + '@github.local';
            const username = profile.username || 'gh_' + profile.id;
            // If email already registered, link GitHub to existing account
            const emailExists = await User.findOne({ email });
            if (emailExists) {
              emailExists.githubId = profile.id;
              if (!emailExists.avatar && profile.photos && profile.photos[0]) {
                emailExists.avatar = profile.photos[0].value;
              }
              await emailExists.save();
              return done(null, emailExists);
            }
            // If username taken, add suffix
            let finalUsername = username;
            const usernameExists = await User.findOne({ username });
            if (usernameExists) {
              finalUsername = username + '_' + profile.id.slice(-4);
            }
            user = new User({
              username: finalUsername,
              email,
              password: 'oauth_' + Math.random().toString(36).slice(-12),
              githubId: profile.id,
              avatar: profile.photos && profile.photos[0] ? profile.photos[0].value : ''
            });
            await user.save();
          }
          return done(null, user);
        } catch(e) { return done(e); }
      }));
    }

    // Google Strategy
    if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: (process.env.SITE_URL) + '/auth/google/callback'
      }, async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ googleId: profile.id });
          if (!user) {
            const email = profile.emails[0].value;
            const displayName = profile.displayName || 'user';
            const baseUsername = displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15) || 'user';
            let finalUsername = baseUsername;
            // If email already registered, link Google to existing account
            const emailExists = await User.findOne({ email });
            if (emailExists) {
              emailExists.googleId = profile.id;
              if (!emailExists.avatar && profile.photos && profile.photos[0]) {
                emailExists.avatar = profile.photos[0].value;
              }
              await emailExists.save();
              return done(null, emailExists);
            }
            // If username taken, add suffix
            const usernameExists = await User.findOne({ username: finalUsername });
            if (usernameExists) finalUsername = baseUsername + '_' + profile.id.slice(-4);
            user = new User({
              username: finalUsername,
              email,
              password: 'oauth_' + Math.random().toString(36).slice(-12),
              googleId: profile.id,
              avatar: profile.photos && profile.photos[0] ? profile.photos[0].value : ''
            });
            await user.save();
          }
          return done(null, user);
        } catch(e) { return done(e); }
      }));
    }
  };

  module.exports = { setupPassport };
  