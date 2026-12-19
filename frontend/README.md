# TokenX Frontend

React (Vite) + SCSS frontend for TokenX, wired to the `tokenx-backend` API and
its Socket.IO live-queue events.

## Setup

```bash
npm install
cp .env.example .env      # point VITE_API_URL / VITE_SOCKET_URL at your backend
npm run dev                 # http://localhost:5173
```

Make sure `tokenx-backend` is running first (default `http://localhost:5000`),
and that its `.env` `CLIENT_URL` is set to `http://localhost:5173` so CORS and
the Socket.IO handshake succeed.

## What's built

- **Auth** — login/register, JWT stored in localStorage, silent refresh on 401
- **Customer** — browse branches → counters → book a token, live "My tokens"
  view with position/status updates pushed over Socket.IO
- **Staff** — queue console: call next, start serving, skip, mark completed,
  live waiting list
- **Admin** — tabbed dashboard: branches, counters, staff accounts, today's
  analytics
- **Socket.IO** — joins `counter:<id>` / `user:<id>` rooms and reacts to
  `queue:updated` / `queue:token_called` to keep views live without polling

## Design notes

The signature visual is the **split-flap "Now Serving" board**
(`NowServingBoard.jsx` + `.board`/`.flap` styles) — a nod to the mechanical
departure boards used in real queue/counter displays, with each character
flipping when the served token changes. Palette is a warm paper neutral
(`#F6F5F1`) with deep navy ink for text/UI and an amber accent lifted from
that board's LED-style digits (`#F2A93B`), plus teal for live/success states
and coral for priority/error states. Type pairs Space Grotesk (headings),
Inter (body/UI), and JetBrains Mono for token codes and stats — anywhere a
number needs to read like a real counter display.

## Not yet built (natural next steps)

- Appointment booking UI (backend routes already exist — `api/client.js` has
  `appointmentApi` ready to use)
- QR code display for check-in (`qrcode.react` is already a dependency)
- Notification inbox UI (`notificationApi` ready)
- Feedback/rating form after a completed token
- AI chatbot widget
- Voice announcement on `queue:token_called` (Web Speech API is a natural fit)
