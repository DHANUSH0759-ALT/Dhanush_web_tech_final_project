import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';

// Forwards async errors to the central error handler
export const h = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Authentication: verifies the JWT stored in the HTTP-only cookie
export const requireAuth = (req, res, next) => {
  try {
    const p = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
    req.user = { id: p.id, role: p.role, name: p.name };
    next();
  } catch {
    res.status(401).json({ message: 'Please log in to continue' });
  }
};

// Authorization: admin only
export const requireAdmin = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(403).json({ message: 'Admin access only' });

// Returns the first validation error as a 400
export const validate = (req, res, next) => {
  const e = validationResult(req);
  if (e.isEmpty()) return next();
  res.status(400).json({ message: e.array()[0].msg, errors: e.array() });
};
