import { Router } from 'express';
import fs from 'fs';
import multer from 'multer';
import { body, param } from 'express-validator';
import { Item, Claim, CATS } from '../models.js';
import { h, requireAuth, validate } from '../middleware.js';

const r = Router();
const EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads',
    filename: (req, f, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + EXT[f.mimetype])
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, f, cb) => EXT[f.mimetype] ? cb(null, true) : cb(Object.assign(new Error('Only PNG, JPG, WEBP or GIF images allowed'), { status: 400 }))
});

const opt = (chain, optional) => optional ? chain.optional() : chain;
const rules = optional => [
  opt(body('type').isIn(['lost', 'found']).withMessage('Type must be lost or found'), optional),
  opt(body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3 to 100 characters'), optional),
  opt(body('category').isIn(CATS).withMessage('Choose a valid category'), optional),
  opt(body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10 to 1000 characters'), optional),
  opt(body('location').trim().isLength({ min: 2, max: 100 }).withMessage('Enter the location'), optional),
  opt(body('date').isISO8601().withMessage('Enter a valid date').custom(v => new Date(v) <= new Date()).withMessage('Date cannot be in the future'), optional),
  body('status').optional().isIn(['open', 'claimed', 'returned']).withMessage('Invalid status')
];
const idRule = param('id').isMongoId().withMessage('Invalid item id');
const canEdit = (item, user) => user.role === 'admin' || String(item.owner) === user.id;
const escRx = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// List with search, filters, sorting and pagination
r.get('/', h(async (req, res) => {
  const { q, category, location, type, status, sort } = req.query;
  const f = {};
  if (['lost', 'found'].includes(type)) f.type = type;
  if (CATS.includes(category)) f.category = category;
  if (['open', 'claimed', 'returned'].includes(status)) f.status = status;
  if (location) f.location = new RegExp(escRx(location), 'i');
  if (q) { const rx = new RegExp(escRx(q), 'i'); f.$or = [{ title: rx }, { description: rx }]; }
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 100);
  const order = sort === 'oldest' ? { date: 1, createdAt: 1 } : { date: -1, createdAt: -1 }; // custom feature: date sorting
  const [items, total] = await Promise.all([
    Item.find(f).sort(order).skip((page - 1) * limit).limit(limit).populate('owner', 'name'),
    Item.countDocuments(f)
  ]);
  res.json({ items, total, page });
}));

r.get('/mine', requireAuth, h(async (req, res) => {
  res.json({ items: await Item.find({ owner: req.user.id }).sort({ createdAt: -1 }) });
}));

r.get('/:id', idRule, validate, h(async (req, res) => {
  const item = await Item.findById(req.params.id).populate('owner', 'name');
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json({ item });
}));

r.post('/', requireAuth, upload.single('image'), rules(false), validate, h(async (req, res) => {
  const { type, title, category, description, location, date } = req.body;
  const item = await Item.create({
    type, title, category, description, location, date,
    image: req.file ? '/uploads/' + req.file.filename : '', owner: req.user.id
  });
  res.status(201).json({ item });
}));

r.put('/:id', requireAuth, idRule, rules(true), validate, h(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (!canEdit(item, req.user)) return res.status(403).json({ message: 'You can only edit your own listings' });
  for (const k of ['type', 'title', 'category', 'description', 'location', 'date', 'status'])
    if (req.body[k] !== undefined) item[k] = req.body[k];
  await item.save();
  res.json({ item });
}));

r.delete('/:id', requireAuth, idRule, validate, h(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (!canEdit(item, req.user)) return res.status(403).json({ message: 'You can only delete your own listings' });
  await Claim.deleteMany({ item: item._id });
  if (item.image) fs.unlink('.' + item.image, () => {});
  await item.deleteOne();
  res.json({ message: 'Item deleted' });
}));

export default r;
