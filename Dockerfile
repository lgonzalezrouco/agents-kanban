FROM node:24-slim

WORKDIR /app

# Install pnpm without Corepack (Corepack + Node 24 breaks on Railway/Nixpacks).
RUN npm install -g pnpm@11.1.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .nvmrc .npmrc ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json

RUN pnpm install --frozen-lockfile --filter backend...

COPY backend ./backend

ENV NODE_ENV=production

CMD ["pnpm", "--filter", "backend", "start"]
