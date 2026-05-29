FROM node:24-slim AS builder

WORKDIR /app

# Install pnpm without Corepack (Corepack + Node 24 breaks on Railway/Nixpacks).
RUN npm install -g pnpm@11.1.1

# Root prepare runs husky; skip in images (no .git, devDeps omitted in runner).
ENV HUSKY=0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .nvmrc .npmrc ./
COPY backend/package.json ./backend/package.json

RUN pnpm install --frozen-lockfile --filter backend...

COPY backend ./backend

RUN pnpm --filter backend build

FROM node:24-slim AS runner

WORKDIR /app

RUN npm install -g pnpm@11.1.1

ENV HUSKY=0
ENV NODE_ENV=production

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .nvmrc .npmrc ./
COPY backend/package.json ./backend/package.json

RUN pnpm install --frozen-lockfile --prod --filter backend...

COPY --from=builder /app/backend/dist ./backend/dist

CMD ["pnpm", "--filter", "backend", "start"]
