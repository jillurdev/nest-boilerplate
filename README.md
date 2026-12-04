# Nest Boilerplate

A clean, production-minded **NestJS 11 + Prisma 7 + PostgreSQL** starter. Clone it, rename it, and start adding feature modules.

## What's included

| Area | Details |
| --- | --- |
| **Sign up** | Register → **6-digit email code** → verify → logged in immediately (first login, no extra step) |
| **Login** | Email + password, **or passwordless with a 6-digit code** emailed to the user |
| **Account** | Profile (bio, birthday, gender, country ...), settings (language, timezone, theme, notification prefs), change password, **change email with a code**, deactivate account, unique username + availability check |
| **Sessions** | One DB row per device (platform, device name, IP). List / revoke one / log out all other devices. Refresh-token rotation |
| **Notifications** | In-app notifications (list, unread count, read, read-all, delete) + push token registration (FCM/APNs) |
| **Admin** | `/admin/*`: users (list, search, create, suspend / ban, change role, force logout), dashboard stats, audit log. Separate module and separate Swagger definition |
| **Audit log** | Who did what (login, password change, role change ...), written by `AuditService.log()` |
| **Roles** | Hierarchy `USER < STAFF < ADMIN < OWNER`. `@Roles(Role.STAFF)` means "STAFF or higher" |
| **Security** | Helmet, CORS allow-list, global rate limit + stricter limits on auth routes, bcrypt, hashed refresh tokens & OTPs, OTP attempt limit + resend cooldown, anti user-enumeration |
| **API shape** | One response envelope, one error envelope, request ids, pagination helper |
| **DX** | Swagger with a **User API / Staff & Admin API dropdown** (`/api/docs`, off in production), env validation (Joi), ESLint + Prettier, Jest, Dockerfile, docker-compose, DB seed |
| **Mail** | Pick one provider with `MAIL_PROVIDER=resend` or `gmail`; Handlebars templates, optional BullMQ queue. Console fallback in dev |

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

> With no mail credentials in development, verification / login / reset codes are **printed in the server console**.

Generate strong secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Project structure

```
prisma/
  schema.prisma              # User, Profile, UserSettings, Session, Otp, Notification, DeviceToken, AuditLog
  seed/                      # owner seed (OWNER_* env vars)
src/
  main.ts                    # tiny: create app → configure → listen
  app.module.ts              # wires modules + global guards / interceptor / filter
  bootstrap/
    app.setup.ts             # helmet, cookies, validation, CORS, prefix
    swagger.setup.ts         # the dropdown definitions (User API / Staff & Admin API)
  config/                    # typed `configs` object + Joi env validation
  database/
    prisma/                  # PrismaService (Prisma 7 + pg adapter), global module
    selects/                 # reusable Prisma `select`s (auth / public / admin user)
  common/
    constants/               # cookie names, regexes
    decorators/              # @Public @Roles @CurrentUser @NormalizeEmail @Trim
    dto/                     # PaginationQueryDto
    enums/                   # re-exports Prisma enums (single source of truth)
    filters/                 # GlobalExceptionFilter + PrismaFilter
    guards/                  # RolesGuard (hierarchical)
    helpers/                 # respond(), paginate()
    interceptors/            # ResponseInterceptor
    interfaces/              # AuthUser, JwtPayload
    messages/                # AppMessages (all user-facing text)
    middleware/              # request id
    swagger/                 # @ApiAuth(), @ApiRoleAuth()
    utils/                   # hashing, cookies, roles, device & request helpers
  modules/
    health/                  # GET /health                              ┐
    auth/                    # register, verify, login, code login ...  │
    users/                   # /users/me: profile, settings, email,     ├─ User API
                             #   deactivate, /users/me/sessions         │
    notifications/           # /notifications + push devices           ┘
    admin/                   #                                          ┐
      users/                 # /admin/users (list, create, status ...)  ├─ Staff & Admin API
      stats/                 # /admin/stats (dashboard numbers)         │
      audit/                 # /admin/audit-logs                        ┘
  shared/
    mail/                    # MailService (facade), MailSenderService, identities
      templates/             # Handlebars: layouts/default.hbs, security/*.hbs
      queue/                 # optional BullMQ queue + processor
      providers/             # resend.provider.ts, gmail.provider.ts, create-mail-provider.ts
    audit/                   # AuditService (global): AuditService.log({...})
  types/express.d.ts         # typed req.user / req.id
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

## Swagger: User API vs Staff & Admin API

Open `/api/docs`. The dropdown at the top (**Select a definition**) switches between:

| Definition | Contains | Source |
| --- | --- | --- |
| 👤 **User API** | Health, Auth, Profile, Sessions, Notifications | `HealthModule`, `AuthModule`, `UsersModule` |
| 🛡️ **Staff & Admin API** | Users Management, Dashboard, Audit Logs (`/admin/*`) | `AdminModule` |

Definitions are listed in `src/bootstrap/swagger.setup.ts`. Anything you put inside `AdminModule` shows up under the admin definition automatically; to add a third API (e.g. "Partner API"), add one entry to `DEFINITIONS`.

Use `@ApiAuth()` on user routes and `@ApiRoleAuth("ADMIN")` on role-protected routes so Swagger shows the padlock and the 401 / 403 responses.

## Roles

| Role | Can do |
| --- | --- |
| `USER` | Own profile |
| `STAFF` | + read users in `/admin/users` |
| `ADMIN` | + create users, suspend / ban / re-activate users ranked below them, force logout |
| `OWNER` | + change roles (USER / STAFF / ADMIN). Created by `npm run db:seed`, cannot be assigned or modified via the API |

Put `@Roles(Role.STAFF)` on an admin controller and override single routes with `@Roles(Role.ADMIN)`.

## Adding a feature module

User-facing part: `modules/posts/` (module, controller, service, `dto/`) → import it in `app.module.ts` and add it to the User API in `swagger.setup.ts`.
Staff-facing part: `modules/admin/posts/` (own controller at `admin/posts`, `@Roles(Role.STAFF)`) → import it in `AdminModule`. It appears in the admin dropdown by itself.

1. Add the model to `prisma/schema.prisma`, then `npm run db:migrate -- --name add_posts`.
2. DTOs go in `dto/*.dto.ts` (Swagger reads them automatically via the Nest CLI plugin).
3. Services return `respond(...)` / `paginate(...)`; messages go in `AppMessages`.

## Auth flow cheat-sheet

**Sign up (first time)**

```
POST /auth/register        { fullName, email, password, username?, phone? }   → 6-digit code emailed
POST /auth/verify-email    { email, otp, deviceId? }                          → account ACTIVE + logged in (cookies + tokens)
POST /auth/resend-otp      { email }                                          → new code (60 s cooldown)
GET  /auth/check-username?username=jillur_21                                  → { available }
```

**Log in**

```
POST /auth/login                  { email, password, deviceId? }
POST /auth/login/request-code     { email }                 → 6-digit code emailed (always 200)
POST /auth/login/verify-code      { email, otp, deviceId? } → logged in
```

**Session**

```
POST /auth/refresh      cookie, or { refreshToken } for mobile → rotates tokens
POST /auth/logout       this device
POST /auth/logout-all   every device
POST /auth/forgot-password  { email }                          → 6-digit code
POST /auth/reset-password   { email, otp, newPassword }        → logs out everywhere
```

**My account (`/users/me`)**

```
GET    /users/me                     user + profile + settings
PATCH  /users/me                     update account + profile fields (send null to clear)
GET    /users/me/settings            PATCH /users/me/settings
PATCH  /users/me/password            logs out everywhere
POST   /users/me/email/request-change   { newEmail, password }  → code sent to the NEW email
POST   /users/me/email/confirm-change   { otp }
POST   /users/me/deactivate          { password }  (soft delete, admin can restore)
GET    /users/me/sessions            DELETE /users/me/sessions/:id    DELETE /users/me/sessions/others
```

**Notifications (`/notifications`)**

```
GET /notifications?unreadOnly=true     (meta.unreadCount included)
GET /notifications/unread-count        PATCH /notifications/read-all
PATCH /notifications/:id/read          DELETE /notifications/:id
POST|DELETE /notifications/devices     register / remove an FCM/APNs token   GET /notifications/devices
```

Create a notification from any service with `notificationsService.notify(userId, { title, body, type? })`.

**Admin (`/admin`)** — `GET /admin/users`, `POST /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/status`, `PATCH /admin/users/:id/role`, `GET|DELETE /admin/users/:id/sessions`, `GET /admin/stats`, `GET /admin/audit-logs`.

Web apps should rely on the httpOnly cookies and ignore the tokens in the body; mobile apps store the tokens securely and send `Authorization: Bearer <accessToken>`.

Access tokens are stateless and short-lived (default 15 min), so a logout takes full effect when the access token expires. A suspended / banned user is blocked immediately because status is checked in the DB on every request.

**Codes:** 6 digits (`OTP_LENGTH`), valid `OTP_EXPIRES_MINUTES` (10), max `OTP_MAX_ATTEMPTS` (5) tries, one new code per `OTP_RESEND_COOLDOWN_SECONDS` (60). Only a keyed hash is stored. Wrong email and wrong code give the same error, so attackers can't discover which emails are registered.

## Email system

Every email goes through **one** provider, chosen with `MAIL_PROVIDER` (`resend` or `gmail`).

```env
MAIL_PROVIDER=resend          # or: gmail
MAIL_FROM="My App <noreply@mydomain.com>"
MAIL_SUPPORT_EMAIL=support@mydomain.com
MAIL_LOGO_URL=https://mydomain.com/logo.png   # optional
MAIL_BRAND_COLOR=#16a34a

# resend
RESEND_API_KEY=re_xxx

# gmail (App Password, not your normal password)
MAIL_USER=you@gmail.com
MAIL_PASSWORD=abcd efgh ijkl mnop
```

- **Resend:** verify your domain and use an address on it in `MAIL_FROM`.
- **Gmail:** turn on 2-Step Verification, then create an App Password at <https://myaccount.google.com/apppasswords>. Gmail can only send as the logged-in account (~500 mails/day), so use Resend in production.
- In `NODE_ENV=production` the chosen provider's credentials are **required**. In development leave them empty and emails are printed in the console.
- **Templates:** Handlebars files in `src/shared/mail/templates/` (`layouts/default.hbs` + `security/*.hbs`), copied to `dist` by `nest-cli.json`. Each email also gets a text/plain alternative and a "request details" block (device, platform, IP, time).
- **Add a template:** add it to `TemplateContextMap` in `mail.types.ts`, create the `.hbs` file, add a method to `MailService`.
- **Sender identities:** `email-identities.ts` derives `security@`, `support@`, `system@` from the domain of `MAIL_FROM` (Gmail keeps its single address).
- **`critical`:** `critical: true` waits for delivery and returns a 500 if it fails (registration and email-change codes). `critical: false` is best effort and never fails the request (alerts, and the anonymous resend / login-code / forgot-password routes, so responses can't reveal whether an email exists).
- **Optional queue:** `MAIL_QUEUE_ENABLED=true` + `REDIS_URL` sends through BullMQ (3 attempts, exponential backoff). Default is off and needs no Redis. The worker runs inside the API process; to scale it separately, run a second Nest app that imports `MailModule`.
- Add another provider (SES, Mailgun ...): implement `MailProvider` in `shared/mail/providers/`, add a `case` in `create-mail-provider.ts` and the value in `env.validation.ts`.

## Audit log

```ts
await this.audit.log({
  action: AUDIT_ACTIONS.ADMIN_USER_ROLE_CHANGED, // add your own in common/constants/audit-actions.ts
  actorId: actor.id,
  targetType: "User",
  targetId: id,
  metadata: { from: "USER", to: "STAFF" },
  ipAddress: getClientIp(req),
});
```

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
