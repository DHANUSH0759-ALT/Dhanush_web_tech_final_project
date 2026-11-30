import { Router } from 'express';
import { body, param } from 'express-validator';
import { Item, Claim } from '../models.js';
import { h, requireAuth, validate } from '../middleware.js';

const r = Router();
r.use(requireAuth);   // every claim route needs login

// Submit a claim
r.post('/', [
  body('itemId').isMongoId().withMessage('Invalid item id'),
  body('message').trim().isLength({ min: 10, max: 500 }).withMessage('Explain why this is yours (10 to 500 characters)')
], validate, h(async (req, res) => {
  const item = await Item.findById(req.body.itemId);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (String(item.owner) === req.user.id) return res.status(400).json({ message: 'You cannot claim your own listing' });
  if (item.status !== 'open') return res.status(400).json({ message: 'This item is no longer open for claims' });
  if (await Claim.findOne({ item: item._id, claimant: req.user.id, status: 'pending' }))
    return res.status(409).json({ message: 'You already have a pending claim on this item' });
  const claim = await Claim.create({ item: item._id, claimant: req.user.id, message: req.body.message });
  res.status(201).json({ claim });
}));

// Claims I submitted
r.get('/mine', h(async (req, res) => {
  res.json({ claims: await Claim.find({ claimant: req.user.id }).sort({ createdAt: -1 }).populate('item', 'title type status') });
}));

// Claims on listings I own
r.get('/received', h(async (req, res) => {
  const ids = (await Item.find({ owner: req.user.id }).select('_id')).map(i => i._id);
  res.json({ claims: await Claim.find({ item: { $in: ids } }).sort({ createdAt: -1 }).populate('item', 'title type').populate('claimant', 'name email') });
}));

// Approve or reject (item owner or admin)
r.patch('/:id/status', [
  param('id').isMongoId().withMessage('Invalid claim id'),
  body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected')
], validate, h(async (req, res) => {
  const claim = await Claim.findById(req.params.id);
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  const item = await Item.findById(claim.item);
  if (!item || (req.user.role !== 'admin' && String(item.owner) !== req.user.id))
    return res.status(403).json({ message: 'Only the listing owner or an admin can review claims' });
  if (claim.status !== 'pending') return res.status(400).json({ message: 'This claim was already reviewed' });
  claim.status = req.body.status;
  await claim.save();
  if (claim.status === 'approved') {
    item.status = 'claimed';
    await item.save();
    await Claim.updateMany({ item: item._id, _id: { $ne: claim._id }, status: 'pending' }, { status: 'rejected' });
  }
  res.json({ claim });
}));

export default r;
