FROM node:22-alpine

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml nx.json tsconfig.base.json jest.preset.js drizzle.config.ts ./
COPY apps ./apps
COPY libs ./libs
COPY drizzle ./drizzle

RUN pnpm install --frozen-lockfile

EXPOSE 3000