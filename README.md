# TokenX — Smart Digital Token & Appointment Management System

Full project: `backend/` (Node.js + Express + MongoDB + Socket.IO) and
`frontend/` (React + Vite + SCSS).

## Quick start

**1. Backend**
```bash
cd backend
npm install
cp .env.example .env      # fill in MONGO_URI, JWT secrets, etc.
npm run seed                # optional demo data + admin/staff logins
npm run dev                 # http://localhost:5000
```

**2. Frontend** (in a second terminal)
```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL / VITE_SOCKET_URL should point at the backend
npm run dev                 # http://localhost:5173
```

Make sure `backend/.env`'s `CLIENT_URL` matches the frontend's URL
(`http://localhost:5173` by default) so CORS and Socket.IO work.

## Demo logins (after `npm run seed`)
| Role  | Email             | Password   |
|-------|-------------------|------------|
| Admin | admin@tokenx.com  | Admin@123  |
| Staff | staff@tokenx.com  | Staff@123  |

Customers self-register from the frontend's "Create an account" page.

## What's included
- Full role-based auth (customer / staff / admin), JWT + bcrypt
- Branch & counter management
- Digital token booking with QR generation, live queue tracking via Socket.IO
- Staff queue console (call next, skip, complete)
- Admin dashboard (branches, counters, staff, today's analytics, date-range reports)
- Baseline AI wait-time estimator (heuristic now, Gemini-ready hook for later)

## Not yet built
- Appointment booking UI (backend routes exist, frontend screen doesn't yet)
- QR check-in display, notification inbox, feedback form UI
- Gemini-powered features: peak-hour analysis, no-show prediction, support chatbot
- WhatsApp/email delivery, voice token announcement

See `backend/README.md` and `frontend/README.md` for details on each half.
