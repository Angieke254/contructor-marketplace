# Contractor Marketplace

A web platform where **clients post construction jobs**, **contractors submit quotes**, and **payments are handled via M-Pesa (Daraja sandbox)**.

Built with **Next.js 14 (App Router)**, **Prisma + PostgreSQL**, and **Auth.js v5**.

## Roadmap

This project follows a 10-week plan (see end of file). Current status:

- [x] **Week 1** — Next.js + Tailwind + Prisma + Postgres connected
- [x] **Week 2** — Auth with roles (Client / Contractor / Admin), middleware, role-gated dashboards
- [x] **Week 3** — Client flow: post jobs, my jobs, job detail
- [x] **Week 4** — Contractor flow: browse jobs, submit quotes, my quotes
- [x] **Week 5** — Quote management: accept/reject, lock job, notify
- [x] **Week 6** — M-Pesa Daraja: STK Push + callback
- [x] **Week 7** — Reviews and job completion
- [x] **Week 8** — Admin panel
- [x] **Week 9** — UI polish and mobile (toasts + mobile sidebar)
- [x] **Week 10** — Testing (45 unit tests via Vitest), deploy (Vercel + Docker, see [DEPLOY.md](./DEPLOY.md)), docs

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up the database

You'll need a running PostgreSQL instance. Options:

- **Docker Compose (recommended)** — reproducible, matches the project claim:
  ```bash
  docker compose up -d
  ```
  This brings up `postgres:16-alpine` on host port `5433` (mapped to container `5432`) with database `contractor_marketplace`, user `postgres`, password `postgres`. Stop with `docker compose down`. To wipe and recreate: `docker compose down -v && docker compose up -d`.
- **Local Postgres** — install Postgres 16 and create a database matching the `DATABASE_URL`.
- **Hosted free tier** — create a project on [Supabase](https://supabase.com) or [Neon](https://neon.tech) and copy the connection string into `DATABASE_URL`.

### 3. Configure environment

Copy `.env.example` to `.env.local` and fill in:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/contractor_marketplace"
NEXTAUTH_SECRET="<run: openssl rand -base64 32>"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Run migrations and seed

```bash
npm run db:migrate -- --name init   # creates tables
npm run db:seed                      # creates 3 demo users
```

Seeded users (all password `password123`):

| Email                  | Role       |
|------------------------|------------|
| `client@demo.com`      | CLIENT     |
| `contractor@demo.com`  | CONTRACTOR |
| `admin@demo.com`       | ADMIN      |

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command               | What it does                              |
|-----------------------|-------------------------------------------|
| `npm run dev`         | Start dev server                          |
| `npm run build`       | Production build                          |
| `npm run start`       | Run production build                      |
| `npm run lint`        | ESLint                                    |
| `npm test`            | Vitest (unit tests, no DB required)       |
| `npm run test:watch`  | Vitest in watch mode                      |
| `npm run db:migrate`  | `prisma migrate dev` (apply + create)     |
| `npm run db:push`     | `prisma db push` (skip migrations, sync)  |
| `npm run db:seed`     | Run `prisma/seed.ts`                      |
| `npm run db:studio`   | Open Prisma Studio                        |
| `npm run db:generate` | Re-generate Prisma client                 |

## Project structure

```
src/
  app/
    (marketing)/    # public: home page
    (auth)/         # login, register
    (app)/          # protected: dashboard, client/, contractor/, admin/
    api/            # /api/auth/[...nextauth], /api/register
  components/
    ui/             # Button, Input, Label, Card (Tailwind primitives)
    auth/           # LoginForm, RegisterForm
    nav/            # TopNav, RoleNav
  lib/
    auth.ts         # NextAuth v5 config
    db.ts           # PrismaClient singleton
    password.ts     # bcrypt wrappers
    roles.ts        # Role enum + ROLE_HOME helpers
    validation/     # zod schemas
  middleware.ts     # role-based route protection
prisma/
  schema.prisma     # User, ContractorProfile, Job, Quote, Payment, Review
  seed.ts           # demo users
```

## Roadmap (10 weeks)

1. **Week 1** — Next.js + Tailwind + Prisma + Postgres
2. **Week 2** — Auth + roles
3. **Week 3** — Client flow (post job, my jobs, job detail)
4. **Week 4** — Contractor flow (browse jobs, submit quotes)
5. **Week 5** — Quote management (accept/reject, lock job)
6. **Week 6** — M-Pesa Daraja integration (STK Push + callback)
7. **Week 7** — Reviews + job completion + B2C payout
8. **Week 8** — Admin panel (verify/suspend + read-only tabs)
9. **Week 9** — UI polish: in-house toast system + mobile-friendly role nav
10. **Week 10** — Test, deploy, docs
