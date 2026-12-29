const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Make a login token for the registered user.
const createToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Register a new user and return their token.
router.post('/register', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'Request body must be an object' });
    }

    const { name, email, password } = req.body;

    // Check the fields before trying to save the user.
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Name, email and password must be text' });
    }
    if (!name.trim()) {
      return res.status(400).json({ message: 'Name cannot be empty' });
    }
    if (name.trim().length > 80) {
      return res.status(400).json({ message: 'Name must be 80 characters or fewer' });
    }
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    if (password.length > 72) {
      return res.status(400).json({ message: 'Password must be 72 characters or fewer' });
    }

    // Store emails in lowercase so the login lookup works consistently.
    const alreadyExists = await User.findOne({ email: cleanEmail });
    if (alreadyExists) {
      return res.status(409).json({ message: 'That email is already registered' });
    }

    // The User model hashes the password before saving.
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password
    });

    res.status(201).json({
      token: createToken(user._id),
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    next(error);
  }
});

// Check the password and return a token when login succeeds.
router.post('/login', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'Request body must be an object' });
    }

    const { email, password } = req.body;

    // Both values are needed to log in.
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password must be text' });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    // Password is hidden by default, so ask for it for comparison.
    const user = await User.findOne({ email: cleanEmail }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Email or password is incorrect' });
    }

    res.json({
      token: createToken(user._id),
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    next(error);
  }
});

// The auth middleware adds the signed-in user to req.user.
router.get('/me', auth, (req, res) => {
  res.json({
    user: { id: req.user._id, name: req.user.name, email: req.user.email }
  });
});

module.exports = router;
