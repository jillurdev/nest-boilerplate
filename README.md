# Nest Boilerplate

A clean, production-minded **NestJS 11 + Prisma 7 + PostgreSQL** starter. Clone it, rename it, and start adding feature modules.

## What's included

| Area | Details |
| --- | --- |
| **Auth** | Register, email OTP verification, login, refresh-token rotation, logout / logout-all, forgot / reset password. JWT in httpOnly cookies *or* `Authorization: Bearer` |
| **Sessions** | One DB row per device (platform, device name, IP, user agent), revocable |
| **Users** | `/users/me`, update profile, change password, admin list / get / change status |
| **Security** | Helmet, CORS allow-list, global rate limit + stricter limits on auth routes, bcrypt, hashed refresh tokens & OTPs, anti user-enumeration |
| **Roles** | `USER` / `ADMIN` / `OWNER` with `@Roles()` (OWNER passes every check) |
| **API shape** | One response envelope, one error envelope, request ids, pagination helper |
| **DX** | Swagger (`/api/docs`, off in production), env validation (Joi), ESLint + Prettier, Jest, Dockerfile, docker-compose, DB seed |
| **Mail** | Resend, with console fallback in dev (no API key needed) |

## Quick start

```bash
cp .env.example .env            # then edit secrets
npm install                     # also runs `prisma generate`
docker compose up -d db         # or point DATABASE_URL at any Postgres
npm run db:migrate -- --name init
npm run db:seed                 # creates the OWNER from OWNER_* env vars
npm run dev
```

- API: `http://localhost:8080/api/v1`
- Swagger: `http://localhost:8080/api/docs`
- Health: `http://localhost:8080/api/v1/health`

> With no `RESEND_API_KEY`, verification / reset codes are **printed in the server console** in development.

Generate strong secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Project structure

```
prisma/
  schema.prisma            # User, Session, Otp (+ enums)
  seed/                    # owner seed (OWNER_* env vars)
src/
  main.ts                  # bootstrap: helmet, cookies, validation, CORS, Swagger
  app.module.ts            # wires modules + global guards / interceptor / filter
  app.controller.ts        # GET /health
  config/                  # typed `configs` object + Joi env validation
  database/prisma/         # PrismaService (Prisma 7 + pg adapter), global module
  common/
    constants/             # cookie names, regexes
    decorators/            # @Public @Roles @CurrentUser @NormalizeEmail @Trim
    dto/                   # PaginationQueryDto
    enums/                 # re-exports Prisma enums (single source of truth)
    filters/               # GlobalExceptionFilter + PrismaFilter
    guards/                # RolesGuard
    helpers/               # respond(), paginate()
    interceptors/          # ResponseInterceptor
    interfaces/            # AuthUser, JwtPayload
    messages/              # AppMessages (all user-facing text)
    middleware/            # request id
    utils/                 # hashing, cookies, device & request helpers
  modules/
    auth/                  # controller, service, otp service, JWT strategy + guard, dto
    users/                 # controller, service, select helpers, dto
  shared/mail/             # MailService (Resend) + templates
  types/express.d.ts       # typed req.user / req.id
```

## Conventions

**Response envelope** (success):

```json
{
  "statusCode": 200,
  "success": true,
  "message": "Users retrieved successfully",
  "timestamp": "2026-01-01T10:00:00.000Z",
  "requestId": "…",
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3, "hasNext": true, "hasPrev": false },
  "data": []
}
```

Return a plain value and it becomes `data`. Use `respond(data, "message")` to set the message, or `paginate(items, total, query, "message")` for lists.

**Errors** always look like `{ statusCode, success: false, message, errors?, path, requestId, data: null }`. Validation errors put the first problem in `message` and all of them in `errors`. 500s never leak internals — they're only logged.

**Auth by default.** Every route requires a JWT unless it has `@Public()`. Restrict by role with `@Roles(Role.ADMIN)`.

**Rate limits.** Global default comes from `THROTTLE_*`. Override a single route with `@Throttle({ default: { limit: 5, ttl: 60_000 } })` (ttl is in **milliseconds**).

## Adding a feature module

```bash
nest g module modules/posts
nest g controller modules/posts --no-spec
nest g service modules/posts --no-spec
```

1. Add the model to `prisma/schema.prisma`, then `npm run db:migrate -- --name add_posts`.
2. Put DTOs in `modules/posts/dto/*.dto.ts` (Swagger picks them up automatically via the Nest CLI plugin).
3. Services return `respond(...)` / `paginate(...)`; messages go in `AppMessages`.
4. Import `PostsModule` in `app.module.ts`.

## Auth flow cheat-sheet

| Endpoint | Purpose |
| --- | --- |
| `POST /auth/register` | Create account (sends OTP when `REQUIRE_EMAIL_VERIFICATION=true`) |
| `POST /auth/verify-email` | `{ email, otp }` → account becomes ACTIVE |
| `POST /auth/resend-otp` | `{ email }` |
| `POST /auth/login` | Sets cookies **and** returns `{ user, accessToken, refreshToken }` |
| `POST /auth/refresh` | Rotates tokens (cookie, or `{ refreshToken }` body for mobile) |
| `POST /auth/logout` | Revokes this device's session |
| `POST /auth/logout-all` | Revokes every session |
| `POST /auth/forgot-password` / `reset-password` | OTP based reset, logs out everywhere |

Web apps should rely on the httpOnly cookies and ignore the tokens in the body; mobile apps store the tokens securely and send `Authorization: Bearer <accessToken>`.

Access tokens are stateless and short-lived (default 15 min), so a logout takes full effect when the access token expires. A suspended / banned user is blocked immediately because status is checked in the DB on every request.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Watch mode |
| `npm run build` / `start:prod` | Compile / run `dist/main` |
| `npm run lint` / `format` | ESLint / Prettier |
| `npm test` | Jest |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:deploy` | `prisma migrate deploy` (production) |
| `npm run db:seed` | Seed the owner account |
| `npm run db:studio` | Prisma Studio |

## Docker

```bash
docker compose up --build     # postgres + api (runs migrations on start)
```

Commit `package-lock.json` and `prisma/migrations/` so builds are reproducible.

## Optional add-ons (not included, to keep the base lean)

File uploads (Cloudinary / S3), push notifications (Firebase), WebSockets (`@nestjs/websockets`), queues (BullMQ + Redis), scheduled jobs (`@nestjs/schedule`).
