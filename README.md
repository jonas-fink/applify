This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy

A push to `main` rebuilds the image on the self-hosted GitHub runner and recreates the container. Portainer shows the Compose project named `applify`. There is no registry.

Before the first deploy, put this env file on the server at `/opt/applify/.env`. The runner user must be able to read it. Do not commit it.

```bash
POSTGRES_URL=postgres://...
AUTH_SECRET=...
AUTH_URL=https://jonasdev.tail2593e2.ts.net:10000
AUTH_TRUST_HOST=true
S3_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com
S3_BUCKET=applify
S3_REGION=auto
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
```

`POSTGRES_URL` is the same Supabase connection string used in local development. If it is the transaction pooler (port 6543), set `prepare: false` on the `postgres()` client in `app/lib/data.ts`. The direct connection and the session pooler do not need that.

Inside the container, Next listens on `0.0.0.0:3000`. Compose publishes that only on `127.0.0.1:3000`, so the app is not on the LAN. Once, on the host:

```bash
tailscale funnel --bg --https=10000 http://127.0.0.1:3000
```

Later pushes only replace the container behind that port. Apply `db/schema.sql` yourself in the Supabase SQL editor when it changes. The container does not run it.

Agent keys live in `api_keys`. Apply `db/schema.sql` when that table, or the OAuth tables, are added. A signed-in user creates a key at `/dashboard/agents`. Claude and Cursor call `POST /api/mcp` with `Authorization: Bearer apl_...`. ChatGPT does not accept that key. On a paid plan it connects to the public `https` URL of `/api/mcp` with OAuth, and the sign-in grants a token for the same tools. The key or grant acts as that user and can list boards and create tasks or subtasks on projects they belong to. ChatGPT cannot reach `localhost`.

The R2 bucket stays private. Its CORS policy should allow `PUT` and `GET` from `https://jonasdev.tail2593e2.ts.net:10000` only. Uploads and downloads use short-lived presigned URLs, so the file bytes do not pass through Funnel.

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
```

Add no policies for `anon` or `authenticated`. Do not `FORCE ROW LEVEL SECURITY`. If nothing else uses the Data API, disable it in the project settings. The app does not need it.
