# Deploying contractor-marketplace

This project is a Next.js 14 App Router app with Prisma + PostgreSQL and
M-Pesa Daraja for payments. Two supported deploy paths are documented
here; both assume you've already run `npm install` and `npm test` once
to confirm the tree is healthy.

## 1. Vercel (zero-config, recommended for staging)

1. Push the repo to GitHub.
2. Import into Vercel — it auto-detects Next.js.
3. Add these environment variables in the Vercel project settings:

   | Variable | Required | Notes |
   |---|---|---|
   | `DATABASE_URL` | yes | Hosted Postgres URL (Supabase / Neon / Railway). |
   | `NEXTAUTH_SECRET` | yes | `openssl rand -base64 32` |
   | `NEXTAUTH_URL` | yes | `https://<your-domain>` (Vercel sets this automatically, but be explicit). |
   | `DARAJA_CONSUMER_KEY` | prod | sandbox or production key from developer.safaricom.co.ke |
   | `DARAJA_CONSUMER_SECRET` | prod | as above |
   | `DARAJA_SHORTCODE` | prod | the Lipa Na M-Pesa paybill / till number |
   | `DARAJA_PASSKEY` | prod | the passkey issued for that shortcode |
   | `DARAJA_BASE_URL` | prod | `https://api.safaricom.co.ke` for production, sandbox URL for staging |
   | `BASE_URL` | yes | the public origin Daraja will POST the callback to (e.g. `https://<your-domain>`) |
   | `DARAJA_CALLBACK_SECRET` | prod | shared secret for verifying callback signatures — see below |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | for Google sign-in |
   | `AUTH_SECRET` | optional | aliases `NEXTAUTH_SECRET`; some platforms expect this name |

4. Add a build command override if your platform needs it:
   `npm run build` (Prisma client generation is wired into `postinstall`,
   so no separate `prisma generate` step is required).
5. Run migrations against the production DB once before the first
   deploy: `DATABASE_URL=... npx prisma migrate deploy`.

> **Callback reachability.** Daraja's sandbox and production both POST
> to whatever `BASE_URL/api/payments/callback` resolves to. On Vercel
> the deployment URL is reachable from the public internet, so no
> tunnel is needed (unlike local dev).

## 2. Docker (self-host / private cloud)

A multi-stage `Dockerfile` is included; it builds Next's standalone
output into a slim Node 20 Alpine image.

```bash
# Build the image
docker build -t contractor-marketplace .

# Run it (inject env from a local file — never commit it)
docker run --rm -p 3000:3000 --env-file .env contractor-marketplace
```

The image expects the same env vars as Vercel. The Postgres database is
**not** bundled — point `DATABASE_URL` at your managed instance.

To bring up Postgres alongside the app for a fully local stack, the
existing `docker-compose.yml` defines a Postgres service on host port
`5433`:

```bash
docker compose up -d          # postgres only
npm run db:migrate -- --name init
npm run db:seed               # optional demo users
docker build -t contractor-marketplace .
docker run --rm -p 3000:3000 \
  --env DATABASE_URL=postgresql://postgres:postgres@host.docker.internal:5433/contractor_marketplace \
  --env NEXTAUTH_SECRET=... --env BASE_URL=http://localhost:3000 \
  contractor-marketplace
```

`host.docker.internal` lets the container reach a Postgres instance
running on the host machine. On Linux you may need
`--add-host=host.docker.internal:host-gateway` instead.

## 3. Securing the Daraja callback

Set `DARAJA_CALLBACK_SECRET` to a long random string. The callback
route (`/api/payments/callback`) will then require the request to
include header `X-Daraja-Signature: hex(HMAC_SHA256(secret, raw_body))`.
Daraja does not currently send this header out of the box — to use it,
front the route with a small middleware that verifies a shared secret
in the URL query (e.g. `?secret=...`) or a Daraja IP allowlist, then
forwards the request with the computed signature. **If you don't set
the env var, the route still works (backwards compatible) but is open
to anyone who can reach the URL.**

## 4. Pre-deploy checklist

- [ ] `npm test` passes locally (60 unit tests across 5 suites: middleware,
  mpesa, validation, open-redirect, auth-route). The suite is pure-function
  only — DB-backed integration tests are intentionally out of scope per
  `vitest.config.ts` and need a live Postgres to run.
- [ ] `npm run build` completes with no type or lint errors.
- [ ] `DATABASE_URL` is reachable from the deploy environment.
- [ ] `NEXTAUTH_SECRET` is set to a fresh 32-byte random value.
- [ ] `BASE_URL` matches the public origin Daraja will POST to.
- [ ] `prisma migrate deploy` has been run against the production DB.
- [ ] In production, `DARAJA_CALLBACK_SECRET` is set.
- [ ] For Google sign-in, the production OAuth redirect URI
      (`https://<your-domain>/api/auth/callback/google`) is registered in
      the Google Cloud console.