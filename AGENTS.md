# AGENTS.md

## Project Context

This is a Windows-based ERP system (Node.js + Express backend, React + Vite frontend). All scripts and commands use PowerShell, not bash.

## Quick Start

```powershell
# Full setup (first time)
.\start.ps1 -Setup

# Normal start
.\start.ps1

# Verify all services running
.\test-setup.ps1
```

## Services Required for Development

PostgreSQL and Redis run as **native Windows services** — not via Docker.
`start.ps1` checks them with `Get-Service -Name "postgresql*"` / `"Redis*"`.

| Service | Port | Must be running |
|---------|------|-----------------|
| PostgreSQL | 5432 | Yes (native Windows service) |
| Redis | 6379 | Yes (native Windows service / Memurai) |
| Ollama | 11434 | For AI features |
| Backend | 3000 | Yes |
| Frontend | 5173 | Yes |

## Key Commands (PowerShell)

```powershell
# Backend
cd backend
npm run dev          # Dev server
npm test             # All tests
npm test -- auth.service.test.js  # Single test file
npm run test:coverage
npm run db:migrate
npm run db:seed

# Frontend
cd frontend
npm run dev
npm run build
npm run lint

# Run from root
.\start.ps1 -Stop    # Stop all
.\start-all.ps1      # Alternative startup
```

## Agent Gotchas

- **Windows only**: Use `npm` directly, not `npm.exe`. Paths use backslashes in scripts but forward slashes work in npm commands.
- **Ollama model**: The model config (`qwen2.5-coder:7b`) is defined in parent directory `../Etiquetas Kitchen/Modelfile` - not in this repo.
- **No Docker**: PostgreSQL and Redis run as native Windows services. Manage them via `services.msc` or `Get-Service` / `Start-Service`.
- **DB password**: Default is `Erp2024@Dev` in database.js, override via `.env`.
- **CORS**: Must match frontend origin exactly in `.env` (`CORS_ORIGIN`).
- **80% test coverage**: Jest enforces threshold - tests will fail below it.
- **Tokens in localStorage**: Auth tokens stored there, clear browser storage if auth state is stuck.
- **Purchase order status machine**: Strict transitions `draft → approved → received → completed` enforced in service layer.
- **No ORM**: Raw SQL via `pg` Pool - model functions return data directly.

## File Locations

| File | Purpose |
|------|---------|
| `backend/server.js` | Express bootstrap |
| `backend/routes/index.js` | Route aggregation |
| `backend/middleware/auth.js` | JWT validation |
| `frontend/src/App.jsx` | React Router setup |
| `frontend/src/services/api.js` | Axios with auth interceptor |
| `start.ps1` | Single-command startup |
| `test-setup.ps1` | Verify all services |
| `CLAUDE.md` | Full developer docs |

## Environment

Required in `backend/.env`:
```
DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
JWT_SECRET, JWT_REFRESH_SECRET
REDIS_HOST, REDIS_PORT
CORS_ORIGIN=http://localhost:5173
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
```

## Tests

```powershell
cd backend

# Unit tests (mocked models)
npm test

# Integration tests (full HTTP via Supertest)
npm run test:integration

# Single file
npm test -- path/to/test.file.test.js
```

## Important Notes

- Backend uses raw SQL (no ORM) - models are stateless async utilities
- AI integration calls local Ollama at `http://localhost:11434`
- Frontend auth interceptor auto-attaches JWT Bearer tokens
- Route structure: public `/login`, protected `/dashboard`, `/compras/*`