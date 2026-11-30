# Campus Lost and Found Portal
Web Technology and Internet Programming - Individual Project, Sai University (2026-27).

Full-stack app: HTML/CSS/JS (ES modules) frontend, Node.js + Express REST API, MongoDB (Mongoose).

## Features
- Register, login, logout (JWT in HTTP-only cookie, bcrypt password hashing)
- Report lost or found items with optional image upload
- Search by keyword, filter by category, location, type and status
- Claims: submit, approve or reject (listing owner or admin)
- User dashboard (my listings, claims received, claims sent)
- Admin dashboard (statistics, category chart, manage items and claims)
- **Custom feature:** date sorting (newest/oldest) and dashboard chart by category
- Security: Helmet, rate limiting, input validation, role checks, upload type and size limits, XSS-safe rendering

## Run locally
```bash
npm install
cp .env.example .env      # fill MONGO_URI and JWT_SECRET
npm run seed              # 12 sample items, 3 users, 2 claims
npm run dev               # http://localhost:5000
```
Seed logins (development only): `admin@sai.edu / Admin@123`, `student@sai.edu / Student@123`.

## API
| Method | Route | Access |
|---|---|---|
| POST | /api/auth/register, /login, /logout | public |
| GET | /api/auth/me | logged in |
| GET | /api/items (q, category, location, type, status, sort, page) | public |
| GET | /api/items/:id | public |
| GET | /api/items/mine | logged in |
| POST | /api/items | logged in (multipart, optional image) |
| PUT / DELETE | /api/items/:id | owner or admin |
| POST | /api/claims | logged in |
| GET | /api/claims/mine, /api/claims/received | logged in |
| PATCH | /api/claims/:id/status | item owner or admin |
| GET | /api/admin/stats, /api/admin/claims | admin |

## Postman
Import `postman/campus-lost-found.postman_collection.json`, set `baseUrl`, run the collection top to bottom (15 requests with tests).

## Deploy (Render + MongoDB Atlas)
1. Push to GitHub. 2. Render: New Web Service, build `npm install`, start `npm start`.
3. Env vars: `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`. 4. Atlas Network Access: allow `0.0.0.0/0`.
5. Run `npm run seed` once locally against the Atlas URI. Note: Render free disk is temporary, so uploaded images may be lost on redeploy.

## AI-use disclosure
Edit this before submitting: state which tools you used (e.g. Claude), for what (project structure, code drafts, debugging), and what you wrote, changed or tested yourself.
