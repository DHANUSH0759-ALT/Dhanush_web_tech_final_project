import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User, Item, Claim } from './models.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User.deleteMany(), Item.deleteMany(), Claim.deleteMany()]);

const hash = p => bcrypt.hash(p, 10);
const [admin, riya, karthik] = await User.create([
  { name: 'Campus Admin', email: 'admin@sai.edu', password: await hash('Admin@123'), role: 'admin' },
  { name: 'Riya Sharma', email: 'student@sai.edu', password: await hash('Student@123') },
  { name: 'Karthik R', email: 'karthik@sai.edu', password: await hash('Student@123') }
]);

const ago = n => new Date(Date.now() - n * 864e5);
const rows = [
  ['found', 'Black laptop charger', 'Electronics', 'HP 65W charger with a frayed cable tie.', 'Library, 2nd floor', 1, riya],
  ['lost', 'Casio FX-991 calculator', 'Electronics', 'Blue cover, initials R.K. written inside.', 'Block A, Room 204', 2, karthik],
  ['found', 'Student ID card', 'ID & Cards', 'Sai University ID card, found near the counter.', 'Main canteen', 2, riya],
  ['lost', 'Hostel room key', 'Keys', 'Single key with a red tag and small bell.', 'Sports complex', 3, karthik],
  ['found', 'Grey hoodie', 'Clothing', 'Size M, grey, no brand, left on a seat.', 'Auditorium', 4, riya],
  ['lost', 'Data Structures textbook', 'Books', 'Cormen, 3rd edition, name on the first page.', 'Library reading hall', 5, karthik],
  ['found', 'Black backpack', 'Bags', 'Contains two notebooks and a water bottle.', 'Bus bay', 5, riya],
  ['lost', 'White wireless earbuds', 'Electronics', 'White charging case with a small scratch.', 'Block B, Lab 3', 6, karthik],
  ['found', 'Steel water bottle', 'Other', 'Silver 750 ml bottle with a green lid.', 'Cricket ground', 7, riya],
  ['lost', 'Brown leather wallet', 'Bags', 'Contains a bus pass and some cash.', 'Admin block', 8, karthik],
  ['found', 'Black-frame spectacles', 'Other', 'Spectacles in a blue hard case.', 'Seminar hall', 9, riya],
  ['lost', '32 GB pen drive', 'Electronics', 'Black SanDisk, has project files.', 'Computer lab', 10, karthik]
];
const items = await Item.create(rows.map(([type, title, category, description, location, d, owner]) =>
  ({ type, title, category, description, location, date: ago(d), owner: owner._id })));
await Claim.create([
  { item: items[0]._id, claimant: karthik._id, message: 'This is my charger, the cable tie is mine.' },
  { item: items[2]._id, claimant: admin._id, message: 'Checking this card against the registrar records.' }
]);
console.log('Seeded: 3 users, 12 items, 2 claims');
await mongoose.disconnect();
