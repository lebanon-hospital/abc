# Backend — build context: repository root
FROM oven/bun:1-slim AS run
# curl for the Coolify/Docker HTTP healthcheck (/v1/health) + OS security patches
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /repo

COPY package.json bun.lock ./
COPY apps/backend/package.json apps/backend/
RUN bun install --frozen-lockfile --production --filter backend \
 && rm -rf /root/.bun/install/cache

COPY apps/backend/src apps/backend/src
COPY apps/backend/drizzle.config.ts apps/backend/tsconfig.json apps/backend/

EXPOSE 3000
WORKDIR /repo/apps/backend
# Apply pending drizzle migrations (advisory-locked) before serving
CMD ["sh", "-c", "bun run src/db/migrate.ts && exec bun run src/index.ts"]
