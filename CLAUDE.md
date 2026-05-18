# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A restaurant/business ERP system (monorepo) with a Node.js + Express backend and React + Vite frontend. Uses PostgreSQL, Redis, and an Ollama AI integration.

## Architecture

### Layering (Backend)

- **Controllers** → parse HTTP requests, delegate to services, return responses
- **Services** → business logic, state transitions, validation; call models for persistence
- **Models** → database access; execute direct SQL via `pg` Pool (no ORM)
- **Middleware** → JWT auth (`authMiddleware` adds `req.user`), rate limiting, CORS, Helmet

### Key Patterns

**Authentication:** JWT Bearer tokens issued at login; refresh tokens (7d) for extension. Frontend `PrivateRoute` blocks unauthenticated routes. Tokens stored in `localStorage`.

**Database:** No ORM — raw SQL via `pg` Pool. Model functions are stateless async utilities (`findByEmail()`, `create()`, `findById()`). Schema managed via `database/migrations/run.js`; initial data via `database/seeds/run.js`.

**AI:** `backend/services/ai.service.js` calls local Ollama (`http://localhost:11434`). Supports streaming (`chatStream()`) and non-streaming (`chat()`).

**Purchase Order status machine:** Strict transitions enforced in the service layer — `draft → approved → received → completed`.

### Frontend Structure

- **Pages** (`src/pages/`) → route-level components managing local state
- **Components** (`src/components/`) → reusable UI (`PrivateRoute`, `AiChat`)
- **Services** (`src/services/`) → Axios wrappers; `api.js` auto-attaches auth tokens
- **Routing** → `App.jsx` uses React Router; public: `/login`; protected: `/dashboard`, `/compras/*`

### Key Files

| File | Purpose |
|---|---|
| `backend/server.js` | Express app bootstrap, full middleware stack |
| `backend/routes/index.js` | Aggregates all route modules |
| `backend/config/database.js` | pg Pool (max 20 connections, 30s idle timeout) |
| `backend/middleware/auth.js` | Bearer token validation |
| `frontend/src/App.jsx` | React Router setup with PrivateRoute |
| `frontend/src/services/api.js` | Axios instance with auth interceptor |

## Commands

### Backend (`cd backend`)

```bash
npm run dev              # Dev server with nodemon (hot reload)
npm start                # Production start

npm test                 # Run all Jest tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report (80% threshold enforced)
npm run test:integration # Integration tests only
npm test -- auth.service.test.js  # Single test file

npm run lint             # ESLint check
npm run lint:fix         # Auto-fix lint errors
npm run format           # Prettier format

npm run db:migrate       # Run migrations
npm run db:seed          # Run seeds
```

### Frontend (`cd frontend`)

```bash
npm run dev              # Vite dev server (port 5173)
npm run build            # Production build
npm run preview          # Preview production build
npm run lint             # ESLint check
npm run lint:fix         # Auto-fix lint errors
npm run format           # Prettier format
```

## Initial Setup

```bash
# Install dependencies
cd backend && npm install
cd ../frontend && npm install

# Configure environment
cp backend/.env.example backend/.env

# Migrate and seed database (PostgreSQL must be running locally)
cd backend && npm run db:migrate && npm run db:seed
```

Access points after startup:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000/api |

## Environment Variables

**Required in `backend/.env`:**

| Variable | Purpose |
|---|---|
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Token signing — change in production |
| `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | Token TTL (default: `1d`, `7d`) |
| `DB_HOST/PORT/NAME/USER/PASSWORD` | PostgreSQL connection |
| `REDIS_HOST/PORT/PASSWORD` | Redis connection |
| `CORS_ORIGIN` | Must match frontend URL |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | AI integration (default: `http://localhost:11434`, `qwen2.5-coder:7b`) |

Use `localhost` for `DB_HOST` and `REDIS_HOST` when running locally.

## Testing Strategy

- **Unit tests:** Services with mocked models; verify business logic in isolation
- **Integration tests:** Full request/response via Supertest
- **Coverage threshold:** 80% lines, functions, branches (Jest enforced)
- **Mocking pattern:** Jest mocks model modules; use `jest.requireActual()` to preserve pure utility functions

## Extending the System

**New API endpoint:**
1. `backend/controllers/newModule.controller.js`
2. `backend/services/newModule.service.js`
3. `backend/models/newModule.model.js` (SQL queries)
4. `backend/routes/newModule.routes.js`
5. Register in `backend/routes/index.js`

**New frontend page:**
1. `frontend/src/pages/NewPage.jsx`
2. Add route in `App.jsx` (wrap in `<PrivateRoute>` if auth-required)
3. `frontend/src/services/newPage.service.js` for API calls using `api.js`

**Schema changes:**
1. Add migration file in `backend/database/migrations/`
2. Run `npm run db:migrate`
3. Update affected model functions

## Common Gotchas

- **CORS errors:** `CORS_ORIGIN` in `.env` must exactly match the frontend origin
- **Ollama failures:** `chatStream()` fails if Ollama is unreachable — verify with `curl http://localhost:11434/api/tags`
- **Stale tokens:** Clear `localStorage` in browser if stuck in a bad auth state
- **Port conflicts:** Default ports 3000, 5173, 5432, 6379 — change in `.env` / `vite.config.js` if occupied
