import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { User } from '../models.js';
import { h, requireAuth, validate } from '../middleware.js';

const r = Router();
const pub = u => ({ id: u._id, name: u.name, email: u.email, role: u.role });
const sign = (res, u) => {
  const token = jwt.sign({ id: u._id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 864e5 });
};

r.post('/register', [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2 to 60 characters'),
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').isLength({ min: 6, max: 100 }).withMessage('Password must be at least 6 characters')
], validate, h(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) return res.status(409).json({ message: 'This email is already registered' });
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  sign(res, u);
  res.status(201).json({ user: pub(u) });
}));

r.post('/login', [
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Enter your password')
], validate, h(async (req, res) => {
  const u = await User.findOne({ email: req.body.email });
  if (!u || !(await bcrypt.compare(req.body.password, u.password)))
    return res.status(401).json({ message: 'Incorrect email or password' });
  sign(res, u);
  res.json({ user: pub(u) });
}));

r.post('/logout', (req, res) => { res.clearCookie('token'); res.json({ message: 'Logged out' }); });

r.get('/me', requireAuth, h(async (req, res) => {
  const u = await User.findById(req.user.id);
  if (!u) return res.status(401).json({ message: 'Account no longer exists' });
  res.json({ user: pub(u) });
}));

export default r;
