FROM node:24-slim AS builder

WORKDIR /app

# Install pnpm without Corepack (Corepack + Node 24 breaks on Railway/Nixpacks).
RUN npm install -g pnpm@11.1.1

# Backend-only image (frontend deploys on Vercel). No frontend/package.json needed for install.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .nvmrc .npmrc ./
COPY backend/package.json ./backend/package.json

RUN pnpm install --frozen-lockfile --filter backend...

COPY backend ./backend

RUN pnpm --filter backend build

FROM node:24-slim AS runner

WORKDIR /app

RUN npm install -g pnpm@11.1.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .nvmrc .npmrc ./
COPY backend/package.json ./backend/package.json

RUN pnpm install --frozen-lockfile --prod --filter backend...

COPY --from=builder /app/backend/dist ./backend/dist

ENV NODE_ENV=production

CMD ["pnpm", "--filter", "backend", "start"]
