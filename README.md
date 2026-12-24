# Docket

Shared project boards for a small team. Tasks, an archive, files, and invites live in one place that people and agents read and write together. Cursor, Claude, and ChatGPT connect as the signed-in user and only see the projects that user belongs to.

Work on a project otherwise splits across a board, a chat, and an assistant session. Status, assignees, checklists, and files sit in one place, and the next instruction to an agent sits in another, with no shared idea of who is a member. Docket is that one surface: a board with a fixed set of statuses, membership as the access boundary, and a small set of agent tools that write through the same path as the UI.

Live: [docket.tail2593e2.ts.net](https://docket.tail2593e2.ts.net) · Brand & design system: [branding.md](./branding.md)

## What it does

- Projects with tasks in **Open**, **In progress**, and **Done**. The archive is a fourth status, not a second table, so completed work stays off the board and still counts in the project summary.
- Priority, due date, assignee, and a subtask checklist on each task.
- Invite links. Owners can see members and remove them. Removing someone clears their assignments, and the last owner cannot be removed.
- Search across the projects you own or have joined, by title and description.
- Files attached to a project or a task. Bytes go to a private Cloudflare R2 bucket through short-lived presigned URLs.
- A project summary of what is done, in progress, and still open. An optional Gemini rewrite only runs when `GEMINI_API_KEY` is set.
- Agent access from `/dashboard/agents`. A bearer key (`dkt_…`) is for Cursor and Claude (legacy `apl_…` keys continue to authenticate). Claude and ChatGPT connectors use OAuth on the public `/api/mcp` URL. Both paths call the same write module as the board, so membership is checked once, in the transaction, not separately in the UI and the tools.

The agent tools are `docket_list_projects`, `docket_list_tasks`, `docket_create_task`, `docket_create_subtask`, `docket_update_task`, and `docket_update_subtask`.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Postgres on Supabase through the `postgres` driver (no ORM), Auth.js credentials with bcrypt, MCP, Cloudflare R2, Docker.

## Local development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Sign-up and login need `POSTGRES_URL` and `AUTH_SECRET` in `.env`. Apply `db/schema.sql` in the Supabase SQL editor. It is not run by the app or the container. File uploads also need the `S3_*` variables listed under Deploy. `GEMINI_API_KEY` is optional.

## Deploy

A push to `main` builds the image in GitHub Actions and pushes it to `ghcr.io/jonas-fink/docket`. The server holds a copy of `docker-compose.yml` and `tailscale/`, and a cron job runs `docker compose pull` and `up -d` every five minutes, so the container is only recreated when the image changed. Portainer shows the Compose project named `docket`.

Before the first deploy, put this env file on the server at `/opt/docket/.env`. The user running Compose must be able to read it. Do not commit it.

```bash
POSTGRES_URL=postgres://...
AUTH_SECRET=...
AUTH_URL=https://docket.tail2593e2.ts.net
AUTH_TRUST_HOST=true
S3_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com
S3_BUCKET=applify
S3_REGION=auto
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
```

`POSTGRES_URL` is the same Supabase connection string used in local development. If it is the transaction pooler (port 6543), set `prepare: false` on the `postgres()` client in `app/lib/data.ts`. The direct connection and the session pooler do not need that.

Inside the container, Next listens on `0.0.0.0:3000`. Compose publishes that only on `127.0.0.1:3000`, so the app is not on the LAN.

The public URL comes from the `tailscale` service in Compose. It joins the tailnet as its own machine, `docket`, and Funnel serves the app at `https://docket.tail2593e2.ts.net` on port 443 (`tailscale/serve.json`). Claude connectors cannot reach Funnel's other ports, so 443 is required, and the host's own 443 is taken by another app. Before the first deploy, create a reusable auth key in the Tailscale admin console and put it on the server at `/opt/docket/tailscale.env`:

```bash
TS_AUTHKEY=tskey-auth-...
```

The key is only used for the first login. The machine state lives in the `tailscale-state` volume. After the first login, disable key expiry for `docket` in the admin console, or the URL goes offline when the node key expires. The tailnet policy must allow Funnel for it, like it does for the host.

Later pushes only replace the app container. The sidecar keeps its state. Apply `db/schema.sql` yourself in the Supabase SQL editor when it changes. The container does not run it.

Agent keys live in `api_keys`. Apply `db/schema.sql` when that table, or the OAuth tables, are added. A signed-in user creates a key at `/dashboard/agents`. Claude and Cursor call `POST /api/mcp` with `Authorization: Bearer dkt_...`. Connectors do not accept that key. Claude custom connectors (claude.ai, Desktop and mobile) and ChatGPT on a paid plan connect to the public `https` URL of `/api/mcp` with OAuth, and the sign-in grants a token for the same tools. The key or grant acts as that user and can list boards and create tasks or subtasks on projects they belong to. The connector URL must end in `/api/mcp`, and connectors cannot reach `localhost`.

The R2 bucket stays private and is still named `applify` from before the rename. Its CORS policy should allow `PUT` and `GET` from `https://docket.tail2593e2.ts.net` only. Uploads and downloads use short-lived presigned URLs, so the file bytes do not pass through Funnel.

Login allows 10 failed attempts per IP and 30 per email in 15 minutes, sign-up 5 accounts per IP and hour (`app/lib/rate-limit.ts`). The counters live in memory, so they reset on restart and assume one container. The IP is the last `X-Forwarded-For` entry, which the Tailscale sidecar sets.

### Supabase before launch

This app talks to Postgres with `POSTGRES_URL`. That role owns the tables, so it bypasses row level security. Enable RLS anyway, and do not force it. With RLS off, the project URL plus the anon key can read `public` tables, including password hashes and invite tokens.

```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
```

Add no policies for `anon` or `authenticated`. Do not `FORCE ROW LEVEL SECURITY`. If nothing else uses the Data API, disable it in the project settings. The app does not need it.
