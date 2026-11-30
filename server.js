import 'dotenv/config';
import fs from 'fs';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import auth from './routes/auth.js';
import items from './routes/items.js';
import claims from './routes/claims.js';
import admin from './routes/admin.js';

fs.mkdirSync('uploads', { recursive: true });
const app = express();
app.set('trust proxy', 1);                         // needed behind Render's proxy
app.use(helmet({ contentSecurityPolicy: false }));  // security headers
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 500 }));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { message: 'Too many login attempts. Try again later.' } }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

app.use('/api/auth', auth);
app.use('/api/items', items);
app.use('/api/claims', claims);
app.use('/api/admin', admin);
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, req, res, next) => {                  // central error handler
  if (['MulterError', 'CastError', 'ValidationError'].includes(err.name)) err.status = 400;
  if (err.code === 11000) { err.status = 409; err.message = 'Already exists'; }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(process.env.PORT || 5000, () => console.log('Server running')))
  .catch(err => { console.error('DB connection failed:', err.message); process.exit(1); });
