# DealerDesk

**Lead & test-ride management dashboard for two-wheeler dealership sales teams.**
Full stack app built with **React 18 + TypeScript** on the frontend and **Node.js + Express + MongoDB** on the backend, with Redis caching, Kafka events and notifications, real-time updates over Socket.IO, and an AI-generated lead summary.

> Status: personal project, in progress.

## Features

- **Lead pipeline board** – drag leads across stages: New → Contacted → Test Ride → Negotiation → Won / Lost
- **Follow-up reminders** – overdue follow-ups are highlighted and listed on their own page
- **Test-ride scheduling** – book rides from a lead; booking moves the lead to the *Test Ride* stage automatically
- **Activity log** – record calls, visits and notes per lead
- **AI lead summary** – one click gives a short summary, a next-best-action and a priority. Uses any OpenAI-compatible LLM API when a key is set, and falls back to a rule engine otherwise
- **Role-based access (JWT)** – salespeople see only their own leads; managers see everything, can reassign leads and get a dashboard
- **Notifications (Kafka consumer)** – a bell in the top bar shows new-lead assignments, test-ride bookings and (for managers) won / lost leads. A Kafka consumer turns events into notifications; without Kafka the same handler runs in-process
- **Real-time updates (Socket.IO)** – when anyone changes a lead, the pipeline board, dashboard and bell update for the owner and managers without a refresh
- **Manager dashboard** – total leads, conversion rate, test rides today, overdue follow-ups, leads by stage and team performance (MongoDB aggregation)

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18, TypeScript, Vite, Redux Toolkit + RTK Query, React Router (protected routes) |
| Backend | Node.js, Express, TypeScript, Mongoose (MongoDB), Zod validation, JWT auth (bcrypt) |
| Caching | Redis (ioredis) – list and dashboard responses, invalidated on writes |
| Events | Apache Kafka (kafkajs) – producer for `lead.assigned`, `lead.stage_changed`, `test_ride.scheduled`; consumer group `dealerdesk-notifications` (idempotent, with retries) |
| Real-time | Socket.IO (JWT-authenticated, rooms per user + managers); client invalidates RTK Query cache on events |
| AI | OpenAI-compatible chat completions API with a rule-based fallback |
| Testing | Jest (backend), Vitest + React Testing Library (frontend) |
| CI | GitHub Actions – typecheck, tests and build for server and client, plus a Docker image build |
| DevOps | Docker, Docker Compose |

Redis, Kafka and the LLM key are **optional**: without them the API still runs (no caching, events are handled in-process, AI uses the rule engine).

## Architecture

```
React (Vite) ──REST──> Express API ──> MongoDB
                           │
                           ├──> Redis   (cache)
                           ├──> Kafka   (domain events → notification consumer)
                           ├──> Socket.IO (live updates to browsers)
                           └──> LLM API (lead insight, with rule-based fallback)
```

```
dealerdesk/
├── client/            React + TypeScript app
│   └── src/
│       ├── app/        Redux store + RTK Query API
│       ├── features/   auth slice
│       ├── components/ LeadCard, Layout, ProtectedRoute, NewLeadForm
│       └── pages/      Login, Pipeline, LeadDetail, FollowUps, TestRides, Dashboard
├── server/            Express + TypeScript API
│   └── src/
│       ├── models/     User, Lead, TestRide, Notification
│       ├── routes/     auth, leads, testRides, dashboard, notifications
│       ├── services/   cache (Redis), events (Kafka producer + consumer), notifications, realtime (Socket.IO), ai (LLM)
│       ├── middleware/ JWT auth, roles, error handling
│       └── utils/      lead insight rules (unit tested)
└── docker-compose.yml MongoDB, Redis, Kafka
```

## Run locally

Prerequisites: Node.js 20+, Docker (for MongoDB/Redis/Kafka).

```bash
# 1. Start MongoDB, Redis and Kafka
docker compose up -d

# 2. API
cd server
cp .env.example .env
npm install
npm run seed      # demo users + leads
npm run dev       # http://localhost:4000

# 3. Frontend (new terminal)
cd client
npm install
npm run dev       # http://localhost:5173
```

Demo logins (password `demo123`): `manager@dealerdesk.dev`, `rahul@dealerdesk.dev`, `sneha@dealerdesk.dev`

To enable the LLM summary, set `LLM_API_KEY` (and optionally `LLM_API_URL`, `LLM_MODEL`) in `server/.env`.

## Tests

```bash
cd server && npm test   # Jest – lead insight rules, notification rules, search escaping
cd client && npm test   # Vitest + React Testing Library – LeadCard, notification time labels
```

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/leads?stage=&q=` | List leads (own leads for salespeople) |
| POST | `/api/leads` | Create lead |
| PATCH | `/api/leads/:id` | Update stage, follow-up, assignment |
| POST | `/api/leads/:id/activities` | Add activity note |
| POST | `/api/leads/:id/insight` | AI summary + next best action |
| GET | `/api/leads/follow-ups/due` | Due / overdue follow-ups |
| GET/POST/PATCH | `/api/test-rides` | List, book and update test rides |
| GET | `/api/dashboard` | Manager stats (manager only) |
| GET | `/api/notifications` | Latest notifications + unread count |
| PATCH | `/api/notifications/:id/read` | Mark one as read |
| POST | `/api/notifications/read-all` | Mark all as read |

## Screenshots

_Add screenshots of the pipeline board, lead page and dashboard here._

## Roadmap

- Send notifications to WhatsApp / push in addition to the in-app bell
- Calendar view for test rides
- Deploy (Render / Railway + MongoDB Atlas)

---
Built by **Shrusti Wankhade** · [LinkedIn](https://www.linkedin.com/in/shrustiwankhade-157982155)
