import { Router } from 'express';
import { User, Item, Claim } from '../models.js';
import { h, requireAuth, requireAdmin } from '../middleware.js';

const r = Router();
r.use(requireAuth, requireAdmin);

// Statistics for dashboard cards and charts (custom feature)
r.get('/stats', h(async (req, res) => {
  const [users, items, claims, open, pending, byCategory, byType] = await Promise.all([
    User.countDocuments(), Item.countDocuments(), Claim.countDocuments(),
    Item.countDocuments({ status: 'open' }), Claim.countDocuments({ status: 'pending' }),
    Item.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Item.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }])
  ]);
  res.json({ totals: { users, items, claims, open, pending }, byCategory, byType });
}));

r.get('/claims', h(async (req, res) => {
  res.json({ claims: await Claim.find().sort({ createdAt: -1 }).populate('item', 'title type').populate('claimant', 'name email') });
}));

export default r;
