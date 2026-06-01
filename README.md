# Cron Job Monitor

> Did my scheduled job actually run last night?

Cron jobs fail silently. No error. No alert. You just wake up to broken data, missed
emails, or a stale database — and no idea when it stopped working. Cron Job Monitor fixes
that with one line of code per job.

- Each cron job pings a unique URL when it completes successfully
- Dashboard tracks every heartbeat in real time
- Missed or late pings trigger Slack or email alerts
- Public status page shows uptime history for all your jobs
- Response-time graphs per monitor — catch jobs that slow down before they fail completely
- Embeddable SVG uptime badge for your README or status page
- Zero dependencies on the jobs themselves — just a single HTTP request

Built because hosted alternatives charge a monthly fee for something you can self-host in
an afternoon.

## Tech Stack

| Layer       | Tech                                            |
| ----------- | ----------------------------------------------- |
| Framework   | Next.js 14 (App Router)                          |
| Database    | PostgreSQL (via Prisma ORM)                      |
| Auth        | NextAuth.js (credentials, JWT sessions)          |
| Alerts      | Nodemailer + Slack Incoming Webhooks             |
| Scheduling  | Vercel Cron / standalone interval loop           |
| Styling     | CSS Modules                                      |
| Deploy      | Vercel (app) + Supabase (database)               |

## Project Structure

```
cron-job-monitor/
├── app/
│   ├── (auth)/                 # login + register (no chrome)
│   ├── (dashboard)/            # authenticated app — guarded by layout.jsx
│   │   ├── dashboard/          # all monitors overview
│   │   ├── monitors/[id]/      # single monitor detail + history
│   │   └── new/                # create new monitor
│   ├── (public)/status/        # public, auth-free status page
│   ├── api/
│   │   ├── auth/[...nextauth]/  # NextAuth handler
│   │   ├── auth/register/      # account creation
│   │   ├── ping/[token]/       # GET/POST heartbeat endpoint
│   │   ├── monitors/           # list + create
│   │   ├── monitors/[id]/      # detail + update + delete
│   │   ├── alerts/             # alert channel config
│   │   └── check-monitors/     # missed-ping detector (cron target)
│   ├── layout.jsx
│   ├── page.jsx                # landing page
│   └── globals.css             # design tokens
├── components/                 # MonitorCard, UptimeBar, PingHistory, AlertConfig, …
├── lib/
│   ├── db.js                   # Prisma client singleton
│   ├── auth.js                 # NextAuth options
│   ├── session.js              # server-side session helpers
│   ├── status.js               # pure status computation
│   ├── alerts.js               # email + Slack dispatch
│   ├── format.js               # date/duration formatting
│   └── scheduler.js            # missed-ping detection + standalone loop
└── prisma/
    ├── schema.prisma
    └── seed.js                 # demo account + sample monitors
```

## Getting Started

### Prerequisites

- Node.js 18.17+
- PostgreSQL database (local or Supabase free tier)
- Slack webhook URL (optional, for Slack alerts)
- SMTP credentials (optional, for email alerts)

### Setup

```bash
npm install
cp .env.example .env          # fill in your credentials
npx prisma migrate dev        # create the schema
npm run db:seed               # optional: demo@cronmonitor.dev / demopassword
npm run dev                   # http://localhost:3000
```

### Environment Variables

See `.env.example`. At minimum you need `DATABASE_URL` and `NEXTAUTH_SECRET`
(`openssl rand -base64 32`). `CRON_SECRET` protects the missed-ping endpoint; Slack/SMTP
vars are optional.

## How It Works

### 1 — Create a monitor

Sign in, click **New monitor**, set the expected interval and a grace period. A unique
ping URL is generated:

```
https://your-app.vercel.app/api/ping/a3f9c2b1d4e7
```

### 2 — Add one line to your cron job

```bash
# Bash
0 2 * * * /scripts/backup.sh && curl -fsS https://your-app.vercel.app/api/ping/a3f9c2b1d4e7

# Node.js
await fetch("https://your-app.vercel.app/api/ping/a3f9c2b1d4e7");

# Python
requests.get("https://your-app.vercel.app/api/ping/a3f9c2b1d4e7")
```

Optionally report run time: append `?duration_ms=1234` (or `?rt=`).

### 3 — Get alerted if it misses

If a ping doesn't arrive within `interval + grace`, the monitor goes **late**, then
**down** after a full extra interval, and your configured channels fire — with a one-hour
cooldown so a prolonged outage produces one alert, not a flood.

## Status model

| Status    | Meaning                                          |
| --------- | ------------------------------------------------ |
| `waiting` | created but never pinged                          |
| `healthy` | last ping arrived within interval + grace         |
| `late`    | past the deadline, within one extra interval      |
| `down`    | more than a full interval past the deadline       |
| `paused`  | monitoring disabled by the user                   |

Status is computed live from `lastPingAt` (see `lib/status.js`), so the dashboard is
always accurate even between scheduler runs.

## API Reference

### `GET|POST /api/ping/:token`

The heartbeat endpoint. Returns `200` even on a database hiccup so it never blocks the
caller's job. Duplicate pings within 60 seconds are ignored.

```json
{ "status": "ok", "monitor": "Nightly database backup", "receivedAt": "2024-07-03T02:00:04.000Z" }
```

### `GET /api/monitors` · `POST /api/monitors`

List the authenticated user's monitors (with live status) / create one (returns the ping URL).

### `PATCH|DELETE /api/monitors/:id`

Update name/interval/grace, pause/resume, or delete.

### `POST /api/alerts` · `DELETE /api/alerts?id=`

Attach or remove a Slack/email alert channel on a monitor you own.

### `GET /api/badge/:token`

A live, embeddable SVG badge (shields-style). Public and token-keyed, so it works
anywhere an image does — drop it into a README:

```markdown
![uptime](https://your-app.vercel.app/api/badge/a3f9c2b1d4e7)
```

Query params: `?style=status` (show live status instead of uptime %), `?days=30`
(uptime window, default 90), `?label=Backups` (override the left label). Colored by
threshold — green ≥99%, amber ≥95%, red below — and CDN-cached for 5 minutes.

### `GET|POST /api/check-monitors`

The missed-ping detector. Protected by `CRON_SECRET` (sent as `Authorization: Bearer`).

## Deployment (Vercel + Supabase)

```bash
vercel deploy
# set env vars in the Vercel dashboard; point DATABASE_URL at Supabase
npx prisma migrate deploy
```

The detector runs as a Vercel Cron job, configured in `vercel.json`:

```json
{ "crons": [{ "path": "/api/check-monitors", "schedule": "*/5 * * * *" }] }
```

Self-hosting outside Vercel? Call `startScheduler()` from `lib/scheduler.js` in a
long-running process, or hit `/api/check-monitors` from any external cron.

## Edge Cases Handled

- Grace period prevents false alerts for jobs that run slightly late
- Duplicate pings within 60 seconds are ignored — protects against retry loops
- The ping endpoint returns `200` even if the database is unreachable — never blocks a job
- Never-pinged monitors are `waiting`, not `down`
- One-hour alert cooldown per monitor prevents spam during prolonged outages
- Status page exposes only safe fields — ping tokens are never leaked

## Roadmap

- [ ] SMS alerts via Twilio
- [ ] Multi-user team support
- [x] Response-time graphs per monitor
- [ ] Weekly digest email
- [x] Embeddable uptime badge

## License

MIT
