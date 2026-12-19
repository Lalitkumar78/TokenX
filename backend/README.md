# TokenX Backend

Node.js + Express + MongoDB backend for **TokenX** — a digital token & appointment
management system with live queue tracking, real-time updates, and AI-assisted
wait-time prediction.

## Stack
- Express.js (REST API)
- MongoDB Atlas + Mongoose
- JWT (access + refresh tokens) + bcryptjs
- Socket.IO (live queue updates, real-time notifications)
- `qrcode` (token QR check-in)
- Gemini API hook (AI features — see `ai/` folder)

## Setup

```bash
npm install
cp .env.example .env      # fill in MONGO_URI, JWT secrets, etc.
npm run seed               # optional: creates a demo branch, counters, admin & staff login
npm run dev                # starts on http://localhost:5000
```

Demo logins after seeding:
| Role  | Email             | Password   |
|-------|-------------------|------------|
| Admin | admin@tokenx.com  | Admin@123  |
| Staff | staff@tokenx.com  | Staff@123  |

Customers self-register via `POST /api/auth/register`.

## Folder Structure

```
tokenx-backend/
├── ai/                   # AI prediction modules (wait time now, peak-hour/no-show later)
├── config/db.js          # MongoDB connection
├── controllers/          # Route logic, one file per resource
├── middleware/           # auth (JWT), role (RBAC), errorHandler
├── models/                # Mongoose schemas: User, Branch, Counter, Token,
│                           # Appointment, Notification, Feedback
├── routes/                # Express routers, mounted in server.js
├── socket/socketHandler.js # Socket.IO init + room management
├── utils/                 # token code/QR generator, JWT signer, seed script
└── server.js               # App entry point
```

## Core Concepts

**Token vs Appointment** — A `Token` is a live, same-day queue entry (walk-in or
generated from an appointment check-in). An `Appointment` is a future-dated
booking; on the appointment day, checking in converts it into a `Token`.

**Queue ordering** — Tokens are served in `tokenNumber` order per counter/day,
with `priority` (emergency / senior citizen / PWD) sorted to the front.

**Live updates** — Clients join Socket.IO rooms:
- `counter:<counterId>` — live queue board / customer queue screen
- `branch:<branchId>` — branch-wide admin dashboard
- `user:<userId>` — personal notifications

Server emits `queue:updated`, `queue:token_called`, and `notification:new`.

**Wait-time estimate** — `ai/waitTimePredictor.js` is a fast heuristic
(`peopleAhead × avgServiceTime × peakHourMultiplier`) safe to run inline on every
booking. The multiplier table is meant to be refreshed periodically by a
Gemini-powered peak-hour analysis job (not yet wired in) rather than calling
the AI API on the request path.

## API Overview

| Resource      | Base path             | Notes                                   |
|---------------|------------------------|------------------------------------------|
| Auth          | `/api/auth`            | register, login, refresh, me            |
| Branches      | `/api/branches`        | admin CRUD, public read                 |
| Counters      | `/api/counters`        | admin CRUD, public live queue read      |
| Tokens        | `/api/tokens`          | customer booking + staff queue control  |
| Appointments  | `/api/appointments`    | future booking + day-of check-in        |
| Notifications | `/api/notifications`   | in-app notification inbox               |
| Feedback      | `/api/feedback`        | post-service rating & comments          |
| Admin         | `/api/admin`           | staff management, analytics, reports    |

All private routes require `Authorization: Bearer <accessToken>`.

## What's Next

- Frontend (React + SCSS) consuming this API and the Socket.IO events
- Gemini-powered: peak-hour analysis job, no-show prediction, support chatbot
- WhatsApp/Email delivery for notifications (channel field already modeled)
- Voice token announcement (frontend TTS, triggered on `queue:token_called`)
