import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const CATS = ['Electronics', 'Books', 'ID & Cards', 'Keys', 'Clothing', 'Bags', 'Other'];

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true }));

export const Item = model('Item', new Schema({
  type: { type: String, enum: ['lost', 'found'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: String, enum: CATS, required: true },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  location: { type: String, required: true, trim: true, maxlength: 100 },
  date: { type: Date, required: true },
  image: { type: String, default: '' },
  status: { type: String, enum: ['open', 'claimed', 'returned'], default: 'open' },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true }));

export const Claim = model('Claim', new Schema({
  item: { type: Schema.Types.ObjectId, ref: 'Item', required: true },
  claimant: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
}, { timestamps: true }));
