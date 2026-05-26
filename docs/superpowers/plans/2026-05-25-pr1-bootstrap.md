# PR 1 — Repo Bootstrap + First Deploy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bootstrap a pnpm monorepo with `backend/` (Express on Railway) and `frontend/` (Vite/React on Vercel), full strict TypeScript + ESLint layer boundaries + Prettier + Vitest, hello-world endpoints wired end-to-end with shared-secret auth, shadcn UI foundation, CI green on `main`, and live deploy URLs.

**Architecture:** Plumbing-first bootstrap — empty layer directories with `.gitkeep`, real code only in `config/env.ts`, `ui/http/` (backend), and the frontend hello-world slice (`application/`, `infrastructure/api/`, `config/container.ts`, `ui/pages/`). Composition roots (`main.ts`, `config/container.ts`) wire layers; `eslint-plugin-boundaries` enforces one-way imports from day one.

**Tech Stack:** Node 24 LTS, pnpm workspaces, Express + tsx + zod + cors (backend), Vite + React + TypeScript + Tailwind v4 + shadcn/ui (frontend), Vitest + supertest (backend), Testing Library (frontend), GitHub Actions, Railway, Vercel.

**Spec:** `docs/superpowers/specs/2026-05-25-pr1-bootstrap-design.md`

---

## File map (created or modified)

| Path                                                 | Responsibility                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------- |
| `pnpm-workspace.yaml`                                | Workspace: `backend`, `frontend`                                    |
| `package.json`                                       | Root scripts: `dev`, `typecheck`, `lint`, `test`, `format`, `build` |
| `.nvmrc`                                             | Pin Node `24`                                                       |
| `.prettierrc`, `.prettierignore`                     | Shared formatting                                                   |
| `.env.example`                                       | Document all env vars (no secrets)                                  |
| `.github/workflows/ci.yml`                           | typecheck → lint → format:check → test → build                      |
| `eslint.config.shared.cjs`                           | Shared ESLint + boundaries rules (required by packages)             |
| `backend/src/config/env.ts`                          | Only file reading `process.env` (zod)                               |
| `backend/src/ui/http/server.ts`                      | Express app factory (exported for tests)                            |
| `backend/src/ui/http/middleware/sharedSecretAuth.ts` | `X-Api-Key` guard                                                   |
| `backend/src/ui/http/routes/healthRouter.ts`         | `GET /health`                                                       |
| `backend/src/ui/http/routes/statusRouter.ts`         | `GET /api/status`                                                   |
| `backend/src/main.ts`                                | Startup: env → listen                                               |
| `backend/railway.toml`                               | Railway service config                                              |
| `backend/tests/*.test.ts`                            | supertest integration tests                                         |
| `frontend/src/application/GetStatusService.ts`       | Use case (no infra imports)                                         |
| `frontend/src/infrastructure/api/StatusApiClient.ts` | fetch + `X-Api-Key`                                                 |
| `frontend/src/config/container.ts`                   | DI composition root                                                 |
| `frontend/src/ui/pages/HomePage.tsx`                 | Hello-world UI                                                      |
| `frontend/vite.config.ts`                            | Dev proxy `/api` → `:3000`                                          |
| `frontend/tests/HomePage.test.tsx`                   | Render smoke (+ optional fetch mock)                                |

---

### Task 1: Root monorepo scaffold

**Files:**

- Create: `pnpm-workspace.yaml`
- Create: `package.json`
- Create: `.nvmrc`
- Modify: `.gitignore`
- Create: `.prettierrc`
- Create: `.prettierignore`

- [ ] **Step 1: Pin Node and init root package**

Run from repo root:

```bash
echo "24" > .nvmrc
pnpm init
pnpm pkg set engines.node=">=24"
pnpm pkg set packageManager="pnpm@11"
pnpm pkg set private=true
```

- [ ] **Step 2: Create workspace file**

Create `pnpm-workspace.yaml`:

```yaml
packages:
  - "backend"
  - "frontend"
```

- [ ] **Step 3: Expand `.gitignore`**

Replace `.gitignore` contents with:

```gitignore
.env
.env.local
node_modules/
dist/
coverage/
.turbo/
.vercel/
.railway/
*.log
.DS_Store
```

- [ ] **Step 4: Add Prettier at root**

Create `.prettierrc`:

```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100
}
```

Create `.prettierignore`:

```text
node_modules
dist
coverage
pnpm-lock.yaml
```

- [ ] **Step 5: Install root dev tooling**

```bash
pnpm add -D -w prettier typescript eslint @eslint/js typescript-eslint eslint-plugin-boundaries eslint-import-resolver-typescript
```

- [ ] **Step 6: Add root scripts**

```bash
pnpm pkg set scripts.dev="pnpm -r --parallel run dev"
pnpm pkg set scripts.typecheck="pnpm -r run typecheck"
pnpm pkg set scripts.lint="pnpm -r run lint"
pnpm pkg set scripts.test="pnpm -r run test"
pnpm pkg set scripts.format="prettier --write ."
pnpm pkg set scripts.format:check="prettier --check ."
pnpm pkg set scripts.build="pnpm --filter frontend run build"
```

- [ ] **Step 7: Commit**

```bash
git add .nvmrc pnpm-workspace.yaml package.json pnpm-lock.yaml .gitignore .prettierrc .prettierignore
git commit -m "chore: bootstrap pnpm monorepo root"
```

---

### Task 2: Scaffold frontend (Vite + shadcn)

**Files:**

- Create: `frontend/` (via CLI)
- Create: layer dirs + `.gitkeep` files

- [ ] **Step 1: Create Vite React TS app**

Run from repo root:

```bash
pnpm create vite frontend --template react-ts
cd frontend && pnpm install
```

- [ ] **Step 2: Init shadcn (immediately — before layering edits)**

```bash
cd frontend
pnpm dlx shadcn@latest init --defaults
pnpm dlx shadcn@latest add card alert spinner
```

Commit scaffold before hand-editing layers:

```bash
cd ..
git add frontend
git commit -m "chore(frontend): vite react-ts scaffold + shadcn init"
```

- [ ] **Step 3: Create empty layer directories**

```bash
mkdir -p frontend/src/{model,application,infrastructure/api,ui/pages,config,shared}
touch frontend/src/model/.gitkeep \
      frontend/src/shared/.gitkeep
```

(`application/`, `infrastructure/`, `ui/`, `config/` get real files in later tasks.)

- [ ] **Step 4: Commit layer folders**

```bash
git add frontend/src/model/.gitkeep frontend/src/shared/.gitkeep
git commit -m "chore(frontend): add empty layer directories"
```

---

### Task 3: Scaffold backend package

**Files:**

- Create: `backend/package.json`
- Create: empty layer dirs

- [ ] **Step 1: Init backend package**

```bash
mkdir -p backend
cd backend
pnpm init
pnpm pkg set type="module"
pnpm pkg set engines.node=">=24"
pnpm add express cors zod
pnpm add -D tsx typescript @types/node @types/express vitest supertest @types/supertest
```

- [ ] **Step 2: Create layer directories**

```bash
mkdir -p backend/src/{model,application,infrastructure,ui/http/middleware,ui/http/routes,shared,config}
mkdir -p backend/tests
touch backend/src/model/.gitkeep \
      backend/src/application/.gitkeep \
      backend/src/infrastructure/.gitkeep \
      backend/src/shared/.gitkeep
```

- [ ] **Step 3: Add backend scripts**

```bash
cd backend
pnpm pkg set scripts.dev="tsx watch src/main.ts"
pnpm pkg set scripts.start="tsx src/main.ts"
pnpm pkg set scripts.typecheck="tsc --noEmit"
pnpm pkg set scripts.test="vitest run"
pnpm pkg set scripts.lint="eslint src tests"
```

- [ ] **Step 4: Install from root and commit**

```bash
cd ..
pnpm install
git add backend
git commit -m "chore(backend): express package scaffold + layer dirs"
```

---

### Task 4: TypeScript strict config (both packages)

**Files:**

- Create: `backend/tsconfig.json`
- Modify: `frontend/tsconfig.json`, `frontend/tsconfig.app.json`, `frontend/tsconfig.node.json`

- [ ] **Step 1: Backend `tsconfig.json`**

Create `backend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["src/**/*.ts", "tests/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 2: Tighten frontend compiler options**

In `frontend/tsconfig.app.json`, under `compilerOptions`, set:

```json
{
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "exactOptionalPropertyTypes": true,
  "baseUrl": ".",
  "paths": {
    "@/*": ["./src/*"]
  }
}
```

(Keep other Vite defaults; merge, do not delete `jsx`, `module`, etc.)

- [ ] **Step 3: Verify typecheck**

```bash
pnpm --filter backend run typecheck
pnpm --filter frontend run typecheck
```

Expected: PASS (no source files beyond scaffold yet may pass with empty dirs).

- [ ] **Step 4: Commit**

```bash
git add backend/tsconfig.json frontend/tsconfig*.json
git commit -m "chore: enable strict TypeScript in both packages"
```

---

### Task 5: ESLint + layer boundaries

**Files:**

- Create: `eslint.config.shared.cjs`
- Create: `backend/.eslintrc.cjs`
- Create: `frontend/.eslintrc.cjs`

- [ ] **Step 1: Shared boundaries config**

Create `eslint.config.shared.cjs` at repo root:

```javascript
/** @type {import('eslint').Linter.Config} */
module.exports = {
  plugins: ["boundaries"],
  settings: {
    "import/resolver": {
      typescript: {
        alwaysTryTypes: true,
      },
    },
    "boundaries/elements": [
      { type: "model", pattern: "src/model/**" },
      { type: "application", pattern: "src/application/**" },
      { type: "infrastructure", pattern: "src/infrastructure/**" },
      { type: "ui", pattern: "src/ui/**" },
      { type: "shared", pattern: "src/shared/**" },
      { type: "config", pattern: "src/config/**" },
      { type: "components", pattern: "src/components/**" },
      { type: "composition", pattern: "src/main.ts" },
    ],
    "boundaries/ignore": ["**/*.test.ts", "**/*.test.tsx", "tests/**"],
  },
  rules: {
    "boundaries/element-types": [
      2,
      {
        default: "disallow",
        rules: [
          { from: ["model"], allow: ["model", "shared"] },
          { from: ["application"], allow: ["application", "model", "shared"] },
          {
            from: ["infrastructure"],
            allow: ["infrastructure", "model", "shared"],
          },
          {
            from: ["ui"],
            allow: ["ui", "application", "model", "shared", "components"],
          },
          { from: ["config", "composition"], allow: ["*"] },
          { from: ["components"], allow: ["components", "shared"] },
        ],
      },
    ],
  },
};
```

- [ ] **Step 2: Backend ESLint config**

Create `backend/.eslintrc.cjs`:

```javascript
const shared = require("../eslint.config.shared.cjs");

/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  env: { node: true, es2022: true },
  extends: ["eslint:recommended", "plugin:@typescript-eslint/recommended"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: "./tsconfig.json",
    tsconfigRootDir: __dirname,
  },
  plugins: ["@typescript-eslint", "boundaries"],
  settings: shared.settings,
  rules: {
    ...shared.rules,
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/consistent-type-imports": "error",
  },
  ignorePatterns: ["dist", "node_modules"],
};
```

Install backend ESLint deps:

```bash
pnpm add -D --filter backend eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin eslint-import-resolver-typescript
```

- [ ] **Step 3: Frontend ESLint config**

Create `frontend/.eslintrc.cjs` (same pattern; add React hooks when linting `src/ui`):

```javascript
const shared = require("../eslint.config.shared.cjs");

/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:react-hooks/recommended",
  ],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: ["./tsconfig.app.json", "./tsconfig.node.json"],
    tsconfigRootDir: __dirname,
  },
  plugins: ["@typescript-eslint", "boundaries", "react-hooks"],
  settings: {
    ...shared.settings,
    react: { version: "detect" },
  },
  rules: {
    ...shared.rules,
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/consistent-type-imports": "error",
  },
  ignorePatterns: ["dist", "node_modules"],
};
```

```bash
pnpm add -D --filter frontend eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin eslint-plugin-react-hooks eslint-import-resolver-typescript
```

Add frontend lint script if missing:

```bash
cd frontend && pnpm pkg set scripts.lint="eslint src tests"
```

- [ ] **Step 4: Verify lint runs**

```bash
pnpm lint
```

Expected: PASS (only `.gitkeep` / scaffold files).

- [ ] **Step 5: Commit**

```bash
git add eslint.config.shared.cjs backend/.eslintrc.cjs frontend/.eslintrc.cjs backend/package.json frontend/package.json pnpm-lock.yaml
git commit -m "chore: add eslint layer boundary rules"
```

---

### Task 6: Backend env validation (TDD)

**Files:**

- Create: `backend/tests/env.test.ts`
- Create: `backend/src/config/env.ts`
- Create: `backend/vitest.config.ts`

- [ ] **Step 1: Vitest config**

Create `backend/vitest.config.ts`:

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
```

- [ ] **Step 2: Write failing env tests**

Create `backend/tests/env.test.ts`:

```typescript
import { afterEach, describe, expect, it } from "vitest";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("loadEnv", () => {
  it("requires DASHBOARD_SECRET", async () => {
    delete process.env.DASHBOARD_SECRET;
    process.env.NODE_ENV = "development";
    const { loadEnv } = await import("../src/config/env.js");
    expect(() => loadEnv()).toThrow(/DASHBOARD_SECRET/);
  });

  it("defaults PORT and CORS_ORIGIN in development", async () => {
    process.env.DASHBOARD_SECRET = "test-secret";
    process.env.NODE_ENV = "development";
    delete process.env.PORT;
    delete process.env.CORS_ORIGIN;
    const { loadEnv } = await import("../src/config/env.js");
    const env = loadEnv();
    expect(env.PORT).toBe(3000);
    expect(env.CORS_ORIGIN).toBe("http://localhost:5173");
  });

  it("requires CORS_ORIGIN in production", async () => {
    process.env.DASHBOARD_SECRET = "test-secret";
    process.env.NODE_ENV = "production";
    delete process.env.CORS_ORIGIN;
    const { loadEnv } = await import("../src/config/env.js");
    expect(() => loadEnv()).toThrow(/CORS_ORIGIN/);
  });
});
```

- [ ] **Step 3: Run test — expect FAIL**

```bash
pnpm --filter backend run test
```

Expected: FAIL — cannot find `../src/config/env.js`

- [ ] **Step 4: Implement `env.ts`**

Create `backend/src/config/env.ts`:

```typescript
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    DASHBOARD_SECRET: z.string().min(1),
    CORS_ORIGIN: z.string().url().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production" && !data.CORS_ORIGIN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CORS_ORIGIN"],
        message: "CORS_ORIGIN is required in production",
      });
    }
  });

export type Env = {
  NODE_ENV: "development" | "test" | "production";
  PORT: number;
  DASHBOARD_SECRET: string;
  CORS_ORIGIN: string;
};

export function loadEnv(): Env {
  const parsed = envSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    DASHBOARD_SECRET: process.env.DASHBOARD_SECRET,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
  });

  const corsOrigin =
    parsed.CORS_ORIGIN ??
    (parsed.NODE_ENV === "production" ? undefined : "http://localhost:5173");

  if (!corsOrigin) {
    throw new Error("CORS_ORIGIN is required in production");
  }

  return {
    NODE_ENV: parsed.NODE_ENV,
    PORT: parsed.PORT,
    DASHBOARD_SECRET: parsed.DASHBOARD_SECRET,
    CORS_ORIGIN: corsOrigin,
  };
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
pnpm --filter backend run test
```

Expected: PASS (3 tests)

- [ ] **Step 6: Commit**

```bash
git add backend/vitest.config.ts backend/tests/env.test.ts backend/src/config/env.ts
git commit -m "feat(backend): zod env validation for PR1 vars"
```

---

### Task 7: Backend auth middleware + HTTP routes (TDD)

**Files:**

- Create: `backend/src/ui/http/middleware/sharedSecretAuth.ts`
- Create: `backend/src/ui/http/routes/healthRouter.ts`
- Create: `backend/src/ui/http/routes/statusRouter.ts`
- Create: `backend/src/ui/http/server.ts`
- Create: `backend/tests/health.test.ts`
- Create: `backend/tests/status.test.ts`

- [ ] **Step 1: Write failing health test**

Create `backend/tests/health.test.ts`:

```typescript
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/ui/http/server.js";

describe("GET /health", () => {
  it("returns 200 without auth", async () => {
    const app = createApp({
      NODE_ENV: "test",
      PORT: 3000,
      DASHBOARD_SECRET: "test-secret",
      CORS_ORIGIN: "http://localhost:5173",
    });
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});
```

- [ ] **Step 2: Write failing status tests**

Create `backend/tests/status.test.ts`:

```typescript
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/ui/http/server.js";

const env = {
  NODE_ENV: "test" as const,
  PORT: 3000,
  DASHBOARD_SECRET: "test-secret",
  CORS_ORIGIN: "http://localhost:5173",
};

describe("GET /api/status", () => {
  it("returns 401 without X-Api-Key", async () => {
    const app = createApp(env);
    const res = await request(app).get("/api/status");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 with invalid key", async () => {
    const app = createApp(env);
    const res = await request(app).get("/api/status").set("X-Api-Key", "wrong");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 200 with valid key", async () => {
    const app = createApp(env);
    const res = await request(app)
      .get("/api/status")
      .set("X-Api-Key", "test-secret");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: "ok",
      service: "agent-dashboard-backend",
    });
  });
});
```

- [ ] **Step 3: Run tests — expect FAIL**

```bash
pnpm --filter backend run test
```

Expected: FAIL — `createApp` not found

- [ ] **Step 4: Implement middleware**

Create `backend/src/ui/http/middleware/sharedSecretAuth.ts`:

```typescript
import type { RequestHandler } from "express";

export function sharedSecretAuth(expectedSecret: string): RequestHandler {
  return (req, res, next) => {
    const apiKey = req.header("X-Api-Key");
    if (apiKey !== expectedSecret) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    next();
  };
}
```

- [ ] **Step 5: Implement routers**

Create `backend/src/ui/http/routes/healthRouter.ts`:

```typescript
import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});
```

Create `backend/src/ui/http/routes/statusRouter.ts`:

```typescript
import { Router } from "express";
import type { Env } from "../../../config/env.js";
import { sharedSecretAuth } from "../middleware/sharedSecretAuth.js";

export function createStatusRouter(env: Env): Router {
  const router = Router();
  router.get(
    "/api/status",
    sharedSecretAuth(env.DASHBOARD_SECRET),
    (_req, res) => {
      res.json({ status: "ok", service: "agent-dashboard-backend" });
    },
  );
  return router;
}
```

- [ ] **Step 6: Implement `createApp`**

Create `backend/src/ui/http/server.ts`:

```typescript
import cors from "cors";
import express from "express";
import type { Env } from "../../config/env.js";
import { healthRouter } from "./routes/healthRouter.js";
import { createStatusRouter } from "./routes/statusRouter.js";

export function createApp(env: Env): express.Express {
  const app = express();
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "X-Api-Key"],
    }),
  );
  app.use(healthRouter);
  app.use(createStatusRouter(env));
  return app;
}
```

- [ ] **Step 7: Run tests — expect PASS**

```bash
pnpm --filter backend run test
```

Expected: PASS (all backend tests)

- [ ] **Step 8: Commit**

```bash
git add backend/src/ui backend/tests
git commit -m "feat(backend): health + authenticated status endpoints"
```

---

### Task 8: Backend `main.ts` + Railway config

**Files:**

- Create: `backend/src/main.ts`
- Create: `backend/railway.toml`

- [ ] **Step 1: Implement startup**

Create `backend/src/main.ts`:

```typescript
import { loadEnv } from "./config/env.js";
import { createApp } from "./ui/http/server.js";

const env = loadEnv();
const app = createApp(env);

app.listen(env.PORT, () => {
  console.log(`Backend listening on port ${env.PORT}`);
});
```

- [ ] **Step 2: Manual smoke (local)**

```bash
cd backend
DASHBOARD_SECRET=dev-secret pnpm dev
```

In another terminal:

```bash
curl -s http://localhost:3000/health
curl -s -H "X-Api-Key: dev-secret" http://localhost:3000/api/status
```

Expected: both return JSON 200.

- [ ] **Step 3: Railway config**

Create `backend/railway.toml`:

```toml
[build]
builder = "NIXPACKS"

[deploy]
startCommand = "pnpm start"
healthcheckPath = "/health"
healthcheckTimeout = 100
restartPolicyType = "ON_FAILURE"
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/main.ts backend/railway.toml
git commit -m "feat(backend): wire main startup + railway config"
```

---

### Task 9: Frontend status slice (TDD)

**Files:**

- Create: `frontend/src/application/GetStatusService.ts`
- Create: `frontend/src/infrastructure/api/StatusApiClient.ts`
- Create: `frontend/src/config/container.ts`
- Create: `frontend/src/vite-env.d.ts` (extend)
- Create: `frontend/vitest.config.ts`
- Create: `frontend/tests/setup.ts`
- Create: `frontend/tests/GetStatusService.test.ts`

- [ ] **Step 1: Frontend Vitest + Testing Library**

```bash
pnpm add -D --filter frontend vitest @testing-library/react @testing-library/jest-dom jsdom
```

Create `frontend/vitest.config.ts`:

```typescript
import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

Create `frontend/tests/setup.ts`:

```typescript
import "@testing-library/jest-dom/vitest";
```

Add script:

```bash
cd frontend && pnpm pkg set scripts.test="vitest run"
```

- [ ] **Step 2: Env types**

Ensure `frontend/src/vite-env.d.ts` includes:

```typescript
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_DASHBOARD_SECRET: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

- [ ] **Step 3: Write failing GetStatusService test**

Create `frontend/tests/GetStatusService.test.ts`:

```typescript
import { describe, expect, it, vi } from "vitest";
import { GetStatusService } from "../src/application/GetStatusService";

describe("GetStatusService", () => {
  it("returns status from fetcher", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      status: "ok",
      service: "agent-dashboard-backend",
    });
    const service = new GetStatusService(fetcher);
    const result = await service.getStatus();
    expect(result).toEqual({
      status: "ok",
      service: "agent-dashboard-backend",
    });
  });

  it("propagates fetcher errors", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("network down"));
    const service = new GetStatusService(fetcher);
    await expect(service.getStatus()).rejects.toThrow("network down");
  });
});
```

- [ ] **Step 4: Run test — expect FAIL**

```bash
pnpm --filter frontend run test
```

Expected: FAIL — module not found

- [ ] **Step 5: Implement application + infrastructure + container**

Create `frontend/src/application/GetStatusService.ts`:

```typescript
export type StatusResponse = {
  status: string;
  service: string;
};

export type StatusFetcher = () => Promise<StatusResponse>;

export class GetStatusService {
  constructor(private readonly fetchStatus: StatusFetcher) {}

  getStatus(): Promise<StatusResponse> {
    return this.fetchStatus();
  }
}
```

Create `frontend/src/infrastructure/api/StatusApiClient.ts`:

```typescript
import type {
  StatusFetcher,
  StatusResponse,
} from "../../application/GetStatusService";

export function createStatusFetcher(
  apiUrl: string,
  apiKey: string,
): StatusFetcher {
  return async (): Promise<StatusResponse> => {
    const base = apiUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/api/status`, {
      headers: { "X-Api-Key": apiKey },
    });
    if (!res.ok) {
      throw new Error(`Status request failed: ${res.status}`);
    }
    return (await res.json()) as StatusResponse;
  };
}
```

Create `frontend/src/config/container.ts`:

```typescript
import { GetStatusService } from "../application/GetStatusService";
import { createStatusFetcher } from "../infrastructure/api/StatusApiClient";

const apiUrl = import.meta.env.VITE_API_URL;
const apiKey = import.meta.env.VITE_DASHBOARD_SECRET;

if (!apiUrl || !apiKey) {
  throw new Error("VITE_API_URL and VITE_DASHBOARD_SECRET must be set");
}

export const getStatusService = new GetStatusService(
  createStatusFetcher(apiUrl, apiKey),
);
```

- [ ] **Step 6: Run tests — expect PASS**

```bash
pnpm --filter frontend run test
```

Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add frontend/src/application frontend/src/infrastructure frontend/src/config frontend/tests frontend/vitest.config.ts frontend/src/vite-env.d.ts frontend/package.json
git commit -m "feat(frontend): GetStatusService + StatusApiClient + container"
```

---

### Task 10: Frontend HomePage + App + Vite proxy

**Files:**

- Create: `frontend/src/ui/pages/HomePage.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/vite.config.ts`
- Create: `frontend/tests/HomePage.test.tsx`
- Create: `frontend/.env.example`

- [ ] **Step 1: Write failing HomePage smoke test**

Create `frontend/tests/HomePage.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomePage } from '../src/ui/pages/HomePage';

vi.mock('../src/config/container', () => ({
  getStatusService: {
    getStatus: vi.fn().mockResolvedValue({
      status: 'ok',
      service: 'agent-dashboard-backend',
    }),
  },
}));

describe('HomePage', () => {
  it('renders backend status after load', async () => {
    render(<HomePage />);
    expect(await screen.findByText(/agent-dashboard-backend/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
pnpm --filter frontend run test
```

Expected: FAIL — `HomePage` not found

- [ ] **Step 3: Implement HomePage**

Create `frontend/src/ui/pages/HomePage.tsx`:

```typescript
import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { getStatusService } from '@/config/container';
import type { StatusResponse } from '@/application/GetStatusService';

type ViewState =
  | { kind: 'loading' }
  | { kind: 'success'; data: StatusResponse }
  | { kind: 'error'; message: string };

export function HomePage() {
  const [view, setView] = useState<ViewState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    getStatusService
      .getStatus()
      .then((data) => {
        if (!cancelled) setView({ kind: 'success', data });
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        if (!cancelled) setView({ kind: 'error', message });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-8 text-foreground">
      <h1 className="text-2xl font-semibold">Agent Dashboard</h1>
      {view.kind === 'loading' && (
        <div className="flex items-center gap-2">
          <Spinner />
          <span>Connecting to backend…</span>
        </div>
      )}
      {view.kind === 'success' && (
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Backend status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p>Status: {view.data.status}</p>
            <p>Service: {view.data.service}</p>
          </CardContent>
        </Card>
      )}
      {view.kind === 'error' && (
        <Alert variant="destructive" className="w-full max-w-md">
          <AlertTitle>Could not reach backend</AlertTitle>
          <AlertDescription>{view.message}</AlertDescription>
        </Alert>
      )}
    </main>
  );
}
```

- [ ] **Step 4: Wire App + Vite proxy**

Replace `frontend/src/App.tsx`:

```tsx
import { HomePage } from "@/ui/pages/HomePage";

export default function App() {
  return <HomePage />;
}
```

Update `frontend/vite.config.ts` — add `server.proxy` (keep existing plugins/aliases):

```typescript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    },
  },
},
```

Create `frontend/.env.example`:

```bash
# Local dev: use proxy — VITE_API_URL can be empty string or http://localhost:5173
VITE_API_URL=
VITE_DASHBOARD_SECRET=dev-secret-change-me
```

Create `frontend/.env.local` for dev (gitignored):

```bash
VITE_API_URL=
VITE_DASHBOARD_SECRET=dev-secret
```

When `VITE_API_URL` is empty, update `StatusApiClient` to use relative URL:

In `createStatusFetcher`, use:

```typescript
const url = apiUrl ? `${apiUrl.replace(/\/$/, "")}/api/status` : "/api/status";
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
pnpm --filter frontend run test
```

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add frontend/src/ui frontend/src/App.tsx frontend/vite.config.ts frontend/tests/HomePage.test.tsx frontend/.env.example
git commit -m "feat(frontend): HomePage hello-world with shadcn UI"
```

---

### Task 11: Root `.env.example` + README

**Files:**

- Create: `.env.example`
- Create: `README.md`

- [ ] **Step 1: Root env documentation**

Create `.env.example`:

```bash
# Backend (Railway / local)
DASHBOARD_SECRET=change-me
PORT=3000
CORS_ORIGIN=http://localhost:5173

# Deferred until later PRs (documented only)
# CURSOR_API_KEY=
# ANTHROPIC_API_KEY=
# GITHUB_TOKEN=

# Frontend (Vercel / local)
VITE_API_URL=
VITE_DASHBOARD_SECRET=change-me
```

- [ ] **Step 2: README**

Create `README.md` with sections:

1. **Overview** — Agent Dashboard monorepo (`backend/` Railway, `frontend/` Vercel)
2. **Prerequisites** — Node 24 (`nvm use`), pnpm 11
3. **Local development**

   ```bash
   cp .env.example backend/.env   # or export vars
   cp frontend/.env.example frontend/.env.local
   pnpm install
   pnpm dev   # runs both packages
   ```

   - Backend: `http://localhost:3000/health`, `http://localhost:3000/api/status` with `X-Api-Key`
   - Frontend: `http://localhost:5173` — Vite proxies `/api` to backend
4. **Commands** — `typecheck`, `lint`, `test`, `format:check`, `build`
5. **Deploy checklist**
   - Railway service root: `backend/`; set `DASHBOARD_SECRET`, `CORS_ORIGIN` = exact Vercel URL
   - Vercel root: `frontend/`; set `VITE_API_URL` = Railway URL, `VITE_DASHBOARD_SECRET` = same secret
6. **Live URLs** — placeholders `<!-- RAILWAY_URL -->`, `<!-- VERCEL_URL -->` to fill after deploy

- [ ] **Step 3: Commit**

```bash
git add .env.example README.md
git commit -m "docs: env template and local dev README"
```

---

### Task 12: GitHub Actions CI

**Files:**

- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Write workflow**

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v4
        with:
          version: 11

      - uses: actions/setup-node@v4
        with:
          node-version-file: ".nvmrc"
          cache: "pnpm"

      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm lint
      - run: pnpm format:check
      - run: pnpm test
      - run: pnpm build
```

- [ ] **Step 2: Run full gate locally**

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

Expected: all PASS.

- [ ] **Step 3: Commit and push**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: typecheck, lint, format, test, and frontend build"
git push origin HEAD
```

Expected: GitHub Actions green on the PR branch.

---

### Task 13: Railway deploy (backend)

**Files:**

- Modify: `README.md` (live URL)

**Prerequisites:** Railway account; `railway` CLI installed.

- [ ] **Step 1: Link Railway project**

From repo root:

```bash
cd backend
railway login
railway init   # or railway link if project exists
```

Set service root directory to `backend/` in Railway dashboard if not inferred.

- [ ] **Step 2: Configure env vars on Railway**

```bash
railway variables set DASHBOARD_SECRET="<same-secret-as-vercel>"
# Set after Vercel deploy — use exact origin, no trailing slash:
railway variables set CORS_ORIGIN="https://<your-vercel-app>.vercel.app"
```

- [ ] **Step 3: Deploy**

```bash
railway up
```

Or connect GitHub repo → deploy on push to `main` with root `backend/`.

- [ ] **Step 4: Verify production endpoints**

```bash
curl -s https://<railway-host>/health
curl -s -H "X-Api-Key: <secret>" https://<railway-host>/api/status
```

Expected: 200 for both.

- [ ] **Step 5: Update README with Railway URL**

```bash
git add README.md
git commit -m "docs: add Railway production URL"
```

---

### Task 14: Vercel deploy (frontend)

**Files:**

- Modify: `README.md` (live URL)

**Prerequisites:** Vercel account; `vercel` CLI optional.

- [ ] **Step 1: Link Vercel project**

```bash
cd frontend
vercel link
```

Set **Root Directory** to `frontend/` in Vercel project settings.

- [ ] **Step 2: Set production env vars**

In Vercel dashboard (or CLI):

| Variable                | Value                              |
| ----------------------- | ---------------------------------- |
| `VITE_API_URL`          | `https://<railway-host>`           |
| `VITE_DASHBOARD_SECRET` | Same as Railway `DASHBOARD_SECRET` |

- [ ] **Step 3: Deploy**

```bash
vercel --prod
```

Or connect GitHub → auto-deploy `main`.

- [ ] **Step 4: Fix CORS if needed**

If browser shows CORS error, set Railway `CORS_ORIGIN` to the **exact** Vercel URL (scheme + host, no path) and redeploy backend.

- [ ] **Step 5: Acceptance — live hello-world**

Open Vercel URL in browser.

Expected: styled `Card` showing `status: ok` and `service: agent-dashboard-backend`.

- [ ] **Step 6: Update README with Vercel URL**

```bash
git add README.md
git commit -m "docs: add Vercel production URL"
```

---

### Task 15: Final PR1 verification

- [ ] **Step 1: Full local gate**

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm format:check && pnpm build
```

Expected: all PASS.

- [ ] **Step 2: CI green on `main`**

Confirm GitHub Actions completed successfully after merge.

- [ ] **Step 3: Spec success criteria checklist**

| #   | Criterion                                | Verify          |
| --- | ---------------------------------------- | --------------- |
| 1   | Root scripts pass                        | Step 1          |
| 2   | `pnpm build` in frontend                 | Step 1          |
| 3   | CI green on `main`                       | Step 2          |
| 4   | Railway `/health` 200                    | Task 13         |
| 5   | Railway `/api/status` + key 200          | Task 13         |
| 6   | Vercel page shows backend status in Card | Task 14         |
| 7   | Empty layer dirs + boundary lint         | Tasks 2–3, 5    |
| 8   | README complete                          | Tasks 11, 13–14 |

- [ ] **Step 4: Open PR**

Title: `PR1: Repo bootstrap + first deploy`

Body should reference spec `docs/superpowers/specs/2026-05-25-pr1-bootstrap-design.md` and list live URLs.

---

## Self-review (plan vs spec)

**Spec coverage:** All sections mapped — monorepo layout (Tasks 1–3), CLI bootstrap sequence (Tasks 2–3), backend endpoints/auth/env (Tasks 6–8), frontend layers/hello-world (Tasks 9–10), tooling (Tasks 4–5, 12), CI/CD (Task 12), Railway/Vercel (Tasks 13–14), error handling (implemented in middleware + HomePage), README/.env.example (Task 11), success criteria (Task 15).

**Placeholder scan:** No TBD/TODO/similar-to tasks.

**Type consistency:** `Env`, `StatusResponse`, `GetStatusService`, `createApp`, `getStatusService` names used consistently across tasks.

**Note for implementers:** If `shadcn add spinner` fails (registry name differs), run `pnpm dlx shadcn@latest search spinner` and add the closest loading component; update `HomePage` import accordingly.
