FROM node:22-alpine
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-workspace.yaml nx.json tsconfig.base.json jest.preset.js drizzle.config.ts ./
COPY apps ./apps
COPY libs ./libs
COPY drizzle ./drizzle
RUN pnpm install
EXPOSE 3000
