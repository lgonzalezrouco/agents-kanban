# SPIKE A — project structure (notes)

- **Monorepo:** Root **pnpm** workspace (`pnpm-workspace.yaml`) with two packages — `backend/` (Node, Express, TypeScript, `tsx`) and `frontend/` (Vite + React + TypeScript) — plus shared root scripts (`typecheck`, `lint`, `test`, `dev`, `build` for the frontend).

- **Backend layout (bootstrap):** Entry at `backend/src/main.ts`; HTTP surface under `backend/src/ui/http/` (server, routes, middleware); environment validation in `backend/src/config/env.ts` with shared env types/helpers under `backend/src/shared/`.

- **Frontend layout (bootstrap + target architecture):** Vite app entry at `frontend/src/main.tsx`; UI in `frontend/src/ui/` and shared UI primitives under `frontend/src/components/`; **application** (`frontend/src/application/`), **infrastructure** (`frontend/src/infrastructure/`), and **wiring** in `frontend/src/config/container.ts` mirror the four-layer direction described in `CLAUDE.md` (full **model** layer and backend parity with that layout are still to grow per the product brief).
