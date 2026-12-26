# Sornelo backend

The backend is an Express API backed by MySQL. Feature code is grouped under `src/modules`, shared request and database code is under `src`, and numbered SQL files in `migrations` define the database structure.

## Local setup

1. Create a MySQL database and a database user with permission to create and alter tables.
2. Copy `.env.example` to `.env` and enter the private database and SMTP settings. Keep `.env` out of source control.
3. From this folder, install the listed packages with `npm install`.
4. Apply the database schema with `npm run db:migrate`.
5. Start the API with `npm run dev` or `npm start`.
6. In a second terminal, start the frontend from `Frontend` with `npm run dev`.
7. Visit `http://localhost:3000/api/health` to check the API and database connection.

The migration runner records applied files in `schema_migrations`. It also tolerates the three existing signup columns when they are already present. Migration `004` copies accounts from the old `signup` table into `users`; migration `014` clears old verification and recovery codes from rows that were copied; migration `015` converts pending numeric codes in `users` to HMAC hashes without invalidating them; migration `016` adds policy acceptance version and timestamp fields. If old signup rows have duplicate emails or player names, the runner reports how many could not become separate accounts. Those original rows remain in `signup` and need an explicit account choice before they can be activated.

## Environment settings

`DATABASE_HOST`, `DATABASE_USER`, and `DATABASE_NAME` are required. `DATABASE_PASSWORD` may be blank for a local database, but production startup requires it and `DATABASE_SSL=true`. `DATABASE_SSL_CA` can hold a provider CA certificate with line breaks encoded as `\n`; the connection verifies certificates. Production startup also requires `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, and a private `OTP_HASH_SECRET` of at least 32 characters. Keep the OTP hash secret stable across deploys; changing it invalidates active hashed codes. `ADMIN_EMAIL` sets the email address allowed into the admin console; it defaults to `hello.sornelo@gmail.com`. `TRUST_PROXY_HOPS` must match the number of trusted reverse proxies in front of the API (commonly `1`); leave it at `0` for direct local development. The session cookie is HTTP only, uses `SameSite=Lax`, lasts seven days, and uses the `Secure` flag in production.

## API routes

Account routes preserve the paths used by the current frontend:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and MySQL health |
| POST | `/api/signup` | Create an account and send a verification code |
| POST | `/api/verify` | Verify email and start a session |
| POST | `/api/resend-otp` | Resend signup verification code (30-second server cooldown) |
| POST | `/api/login` | Start a session or prompt verification for an unverified account |
| POST | `/api/logout` | Revoke the current session |
| GET | `/api/me` | Read the current player |
| POST | `/api/forgot-password` | Request a recovery code |
| POST | `/api/reset-password` | Change password with a recovery code |

Authenticated feature routes use the HTTP only session cookie. A bearer session token is also accepted for non-browser clients.

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/api/personal-habits` | List or add habits for a date (`?date=YYYY-MM-DD`) |
| GET | `/api/personal-habits?from=YYYY-MM-DD&to=YYYY-MM-DD` | Read habits and logs for a date range |
| PUT | `/api/personal-habits/:habitId/log` | Set a daily status; use `status: "unset"` to clear it |
| DELETE | `/api/personal-habits/:habitId` | Archive a habit and preserve its history |
| GET, POST | `/api/guilds` | List joined guilds or create one |
| DELETE | `/api/guilds/:guildId/membership` | Leave and promote a new leader when needed |
| DELETE | `/api/guilds/:guildId/members/:playerId` | Leader removes a guild member |
| POST | `/api/guilds/:guildId/invites` | Invite an existing player by username |
| GET | `/api/guilds/invites` | List invites for the current player |
| POST | `/api/guilds/invites/:inviteId/accept` | Accept a guild invite |
| POST | `/api/guilds/invites/:inviteId/decline` | Decline a guild invite |
| POST | `/api/guilds/:guildId/habits` | Create a guild habit |
| PUT, DELETE | `/api/guilds/:guildId/habits/:habitId` | Update or remove a guild habit |
| POST | `/api/guilds/:guildId/habits/:habitId/completions` | Complete a guild habit and earn guild-only XP |
| PUT | `/api/guilds/:guildId/profile-avatar` | Group leader changes the group picture |
| PUT | `/api/me/profile-photo` | Save or clear a JPEG, PNG, or WebP profile photo |
| PUT | `/api/me/username` | Update a player name using letters, numbers, periods, and underscores |
| GET | `/api/badges` | Read current badge progress |
| POST | `/api/login-rewards/claim` | Claim all unclaimed daily login XP and streak bonuses |
| GET | `/api/dashboard` | Read a player dashboard summary |
| GET | `/api/admin/overview` | Read signup, activity, and cohort retention metrics excluding test accounts (admin only) |
| GET | `/api/admin/users` | Search and page through accounts (admin only) |
| GET | `/api/admin/spam` | List accounts matched by spam review checks (admin only) |
| PUT | `/api/admin/users/:userId/status` | Suspend or restore an account (admin only) |
| PUT | `/api/admin/users/:userId/test-status` | Mark or unmark a test account excluded from analytics (admin only) |
| POST | `/api/admin/users/:userId/review` | Dismiss a spam check from the review queue (admin only) |
| GET, POST | `/api/skills` | List or create skills |
| DELETE | `/api/skills/:skillId` | Remove a skill from the current player's list |
| POST | `/api/skills/:skillId/practice` | Add 10% skill progress |
| GET, POST | `/api/personal-achievements` | List or create personal achievements |
| DELETE | `/api/personal-achievements/:achievementId` | Remove a personal achievement from the current player's list |
| POST | `/api/personal-achievements/:achievementId/earn` | Mark a personal achievement earned |

Guild creation, invite acceptance, leader-only kickouts, leader handover, and guild habit rewards run inside database transactions. Players join through an accepted invitation. Membership limits are two guilds per player and five members or reserved invite slots per guild.

Auth endpoints have per-IP request limits. Verification and password recovery codes allow five guesses; a fresh code is required after that. Recovery emails are throttled per account, and verification email resends retain their database-backed cooldown. Verification and recovery codes are stored as HMAC hashes, scoped to the email and code purpose. Unsafe browser API requests require a same-origin `Origin`; bearer-token API clients can omit it. API responses are marked `no-store`, and Helmet supplies CSP and standard security headers.

## Project layout

```text
src/
  config/             Environment and MySQL pool
  middleware/         Authentication, errors, and route handling
  modules/
    auth/              Signup, sessions, verification, and password recovery
    guilds/            Guilds, members, invites, habits, and XP
    personal-habits/   Personal habits and daily logs
    progress/          Dashboard, skills, and personal achievements
  shared/              Validation and common request utilities
migrations/            Ordered, versioned MySQL schema changes
scripts/migrate.js     Migration runner
```

## Deployment

Build the frontend with `npm run build` from `Frontend`, then run `npm start` from `Backend` with `NODE_ENV=production`. The API serves `Frontend/dist` when it exists, so the app and its HTTP only session cookie use one origin. Set `FRONTEND_DIST_PATH` if the built directory is somewhere else. If a platform serves the frontend separately, configure its reverse proxy to send `/api/*` to the backend on the same public origin, preserve the public `Host` and `X-Forwarded-Proto` headers, and set `TRUST_PROXY_HOPS` to the actual proxy count.

Use `.env.production.example` as the list of backend settings to create on the VPS; do not upload `.env` or commit real secrets. Set `NODE_ENV=production`, database TLS, a private `OTP_HASH_SECRET` with at least 32 random characters, production SMTP credentials, and `TRUST_PROXY_HOPS` to the actual trusted proxy count. The DB CA can be supplied as `DATABASE_SSL_CA` or mounted read-only and referenced through `DATABASE_SSL_CA_FILE`. The API serves `Frontend/dist` in production, so route the site and `/api/*` through the same public origin and preserve the public `Host` and `X-Forwarded-Proto` headers.

Run `npm run db:migrate` once as a release step using the production database settings, before starting the new backend. Then start the backend with `npm start` and verify `/api/health` through the public origin. The backend rate limits use an in-memory store; run one backend instance until a shared store is configured. The migrations were applied to the development database in this workspace, not to a production database.

### VPS container build

The repository root `Dockerfile` builds the frontend and runs the API and built site from one production container. Build it from the repository root with `docker build -t sornelo:release .`. Store the production environment file outside the repository (for example `/etc/sornelo/backend.env`), configure a MySQL database reachable from the VPS with TLS, and put the container behind an HTTPS reverse proxy on the same domain. Bind the app port to localhost so it is not exposed directly: `docker run -d --name sornelo --restart unless-stopped --env-file /etc/sornelo/backend.env -v /etc/sornelo/mysql-ca.pem:/etc/sornelo/mysql-ca.pem:ro -p 127.0.0.1:3000:3000 sornelo:release`.

Run schema changes before replacing or starting the app container: `docker run --rm --env-file /etc/sornelo/backend.env sornelo:release npm run db:migrate`. Keep one app container while rate limits use the in-memory store. The root Docker build excludes `.env` files; runtime secrets are supplied only through the external environment file.


Before enabling public signup, finish the draft Privacy Notice and Terms at `/privacy` and `/terms`: replace the legal owner, country, address, age, hosting/email providers, processing regions, log and backup retention, and governing-law placeholders; review the final text for each launch country. The current signup acceptance versions are Terms `draft-1` and Privacy Notice `draft-2` in `src/modules/auth/auth.service.js` and `Frontend/src/pages/policies/PolicyPages.jsx`; update both when publishing revised policies.

User retention cohorts begin on the UTC date of a user's first successful authenticated visit. Day 1, 2, 7, and 30 count activity on that exact UTC calendar date after the cohort date. Daily activity is unique per user and UTC date. Test accounts are excluded from admin analytics. Activity history starts when migration `020_add_user_retention_tracking.sql` is deployed because earlier daily visits and first-login dates were not stored.

Daily login XP and streak state use UTC calendar dates. The first authenticated visit on each UTC day creates an unclaimed 10 XP reward. A 7, 14, 30, 60, or 100 day streak adds 50, 100, 300, 600, or 1,000 XP respectively. Players claim pending rewards from the Daily Login XP app badge; unclaimed days remain available. Returning after one missed UTC date recovers the streak; returning after two or more missed dates starts a new one. Migrations `021_add_login_streak_rewards.sql` and `024_add_claimable_login_rewards.sql` store streak state and reward details. Migration `023_remove_streak_notifications.sql` removes the unused browser push subscription and reminder tables.

Personal habits, check-ins, tomorrow's routine, guilds, invitations, guild habits and EXP, skills, personal achievements, and derived badges are loaded from the account API. The landing page's missions remain sample content.
