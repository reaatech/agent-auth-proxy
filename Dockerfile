# syntax=docker/dockerfile:1
# For production, pin to a specific digest: docker buildx imagetools inspect node:26-alpine
FROM node:26-alpine AS builder

WORKDIR /app

RUN npm install --global pnpm@12.29.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages/server/package.json ./packages/server/

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm build
RUN pnpm --filter @reaatech/agent-auth-proxy-server --prod deploy --frozen-lockfile /prod/agent-auth-proxy

FROM node:26-alpine AS runtime

RUN apk upgrade --no-cache && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx && \
    addgroup -g 10001 -S nodejs && \
    adduser -S -G nodejs -u 10001 nodejs

WORKDIR /app

COPY --from=builder /prod/agent-auth-proxy ./packages/server

USER nodejs

EXPOSE 3000

WORKDIR /app/packages/server

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => r.statusCode === 200 ? process.exit(0) : process.exit(1)).on('error', () => process.exit(1))"

CMD ["node", "dist/bin.js"]
