const express = require('express');
const passport = require('passport');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const router = express.Router();

// @desc    Auth with Google
// @route   GET /auth/google
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

// @desc    Google auth callback
// @route   GET /auth/google/callback
router.get('/google/callback', passport.authenticate('google', { failureRedirect: '/' }), (req, res) => {
  res.redirect('/');
});

// @desc    Register new local user
// @route   POST /auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;
    
    if (!email || !password || !firstName) {
      return res.status(400).json({ error: 'Please provide email, password, and first name' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const newUser = await User.create({
      email: email.toLowerCase(),
      password: password, // will be hashed in create
      displayName: `${firstName} ${lastName || ''}`.trim(),
      firstName,
      lastName
    });

    req.login(newUser, (err) => {
      if (err) return res.status(500).json({ error: 'Error logging in' });
      return res.json({ message: 'Registration successful', user: newUser });
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// @desc    Login local user
// @route   POST /auth/login
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) {
      console.error('Passport auth error:', err);
      return res.status(500).json({ error: 'Server error' });
    }
    if (!user) {
      console.error('Passport auth fail (no user):', info);
      return res.status(401).json({ error: info.message });
    }

    req.login(user, (err) => {
      if (err) {
        console.error('Req.login error:', err);
        return res.status(500).json({ error: 'Error logging in' });
      }
      return res.json({ message: 'Login successful', user });
    });
  })(req, res, next);
});

// @desc    Logout user
// @route   GET /api/logout
router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) { return next(err); }
    res.json({ message: 'Logged out successfully' });
  });
});

// @desc    Get current user
// @route   GET /api/current_user
router.get('/current_user', (req, res) => {
  res.json(req.user || null);
});

module.exports = router;
