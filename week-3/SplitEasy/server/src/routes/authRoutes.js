import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtExpiresIn, getJwtSecret } from '../config/env.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { normalizeText } from '../utils/validators.js';

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId) {
  return jwt.sign({ userId }, getJwtSecret(), {
    expiresIn: getJwtExpiresIn(),
  });
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const name = normalizeText(req.body?.name);
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password = req.body?.password;

    if (!name) {
      return res.status(400).json({ error: 'Name is required.' });
    }
    if (name.length > 50) {
      return res
        .status(400)
        .json({ error: 'Name must be 50 characters or fewer.' });
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters.' });
    }
    if (password.length > 128) {
      return res
        .status(400)
        .json({ error: 'Password must be 128 characters or fewer.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(400)
        .json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    const safeUser = user.toJSON();
    const token = signToken(safeUser.id);
    return res.status(201).json({ token, user: safeUser });
  } catch (error) {
    if (error?.code === 11000) {
      return res
        .status(400)
        .json({ error: 'An account with this email already exists.' });
    }
    return next(error);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password = req.body?.password;

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Password is required.' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const safeUser = user.toJSON();
    const token = signToken(safeUser.id);
    return res.json({ token, user: safeUser });
  } catch (error) {
    return next(error);
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  return res.json({ user: req.user.toJSON() });
});

export default router;
