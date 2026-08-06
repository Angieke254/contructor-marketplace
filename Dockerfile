# syntax=docker/dockerfile:1.7
# Multi-stage build for contractor-marketplace (Next.js 14 standalone output).
#
# Produces a slim runtime image that runs `node server.js` from the
# `standalone` directory Next emits when `output: "standalone"` is set
# in next.config.mjs. The `public/` and `.next/static/` directories are
# copied in alongside; Prisma engine binaries go in node_modules/prisma.
#
# Build:  docker build -t contractor-marketplace .
# Run:    docker run --rm -p 3000:3000 --env-file .env contractor-marketplace

# ---------- Stage 1: deps ----------
FROM node:20-alpine AS deps
WORKDIR /app

# Install OS deps required by Prisma's optional `binary` engine on Alpine.
# (Postgres only — no native build tools needed at install time.)
RUN apk add --no-cache libc6-compat openssl

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- Stage 2: build ----------
FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# `output: "standalone"` is set in next.config.mjs; this is what makes
# the resulting image small (only the bits the runtime actually needs).
RUN npx prisma generate
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- Stage 3: runner ----------
FROM node:20-alpine AS runner
WORKDIR /app

RUN apk add --no-cache openssl
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Non-root runtime user.
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 --ingroup nodejs nextjs

COPY --from=build /app/public              ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static     ./.next/static

USER nextjs
EXPOSE 3000

# Default CMD assumes the runtime env (DATABASE_URL, NEXTAUTH_SECRET,
# BASE_URL, DARAJA_*, etc.) is injected via --env-file or orchestrator.
# `node server.js` is what Next's standalone output emits.
CMD ["node", "server.js"]