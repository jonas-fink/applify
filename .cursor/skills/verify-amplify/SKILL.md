---
name: verify-amplify
description: >-
  Drive the Amplify web app in my-app the way a user does and prove the result.
  Use when changing Amplify UI, login, sign-up, projects, boards, tasks, or
  project search, or when asked to verify, reproduce, or screenshot the app.
  Launch the isolated dev server, use the real forms, and keep proof artifacts.
---

# Verify Amplify

Amplify is the Next.js app in `my-app`. A user signs in with email and password, then works on shared project boards. The primary surface is the web UI at the verification origin. File upload also talks to private object storage. Invite links are a second entry that is not in the feature map yet.

The database is the shared Postgres in `my-app/.env` (`POSTGRES_URL`). Two servers on two ports still write the same rows. Run one verification at a time. Never drive a dev server this skill did not start, including anything already listening on port 3000.

## Launch

From `my-app`:

```bash
.cursor/skills/verify-amplify/scripts/launch.sh
```

Optional: `VERIFY_PORT=3107` (the default). The script refuses to start when that port is taken or when `.verify/run/server.pid` still belongs to a live process.

Ready means `GET /` returns 200 and the body contains the heading text `Log in`. The script waits up to 90 seconds and prints `ready http://127.0.0.1:<port>`. The log is `.verify/run/server.log`. The origin is `.verify/run/origin`.

`pnpm exec next dev` loads `my-app/.env`. `POSTGRES_URL` and `AUTH_SECRET` must be set or sign-up and login fail at the database. Do not print those values.

`launch.sh` sets `AUTH_URL` to the verification origin and `AUTH_TRUST_HOST=true` for that process only. The `.env` value points at the deployed host. Leaving it in place sends the browser off this server after sign-in.

Teardown is `scripts/cleanup.sh`. See Cleanup.

## Doctor

Run this before driving, and again whenever the page looks wrong:

```bash
.cursor/skills/verify-amplify/scripts/doctor.sh
```

It is read-only. It passes only when all of these are true:

- `.verify/run/server.pid` is alive and owns the listener on the port in `.verify/run/origin`.
- Cookieless `GET /` is 200 and contains `Log in`.
- Cookieless `GET /dashboard` is a redirect (302, 303, 307, or 308), not the projects page.
- `my-app/.env` contains non-empty `POSTGRES_URL` and `AUTH_SECRET` keys. The script prints the key names only.

If doctor fails, stop. Read `.verify/run/server.log`. Do not point the browser at a different port to "make it work."

## Drive

Use the Cursor IDE browser (`cursor-ide-browser`). Read `.verify/run/origin` and substitute it for `{origin}` below. Feature recipes live in `features/`. Read `features/README.md` first, then the one feature file you are proving.

Session cookies ignore the port. A browser that already signed in to `localhost` is signed in here too. If `{origin}/sign-up` or `{origin}/` lands on `Projects`, choose `Sign out` and start the recipe again. That existing session is not proof.

Tool sequence for a browser step:

1. `browser_navigate` with `url` set to the recipe URL. Omit `position`.
2. `browser_lock` with `action` `lock`.
3. `browser_snapshot`. Act on the roles and accessible names in the feature file.
4. `browser_fill` for text fields and `browser_click` for buttons and links. Both take the `ref` from the latest snapshot. Match that ref to the accessible name in the feature file. The tools do not accept a role argument.
5. `browser_snapshot` again after the action that should change state.
6. `browser_lock` with `action` `unlock` when the recipe is done.

Prefer the accessible name from the feature file over coordinates. There is no test-only API. Do not insert rows with SQL to simulate a click.

## Evidence

Write proof under `my-app/.verify/artifacts/<feature-id>/`. Cleanup must leave this directory in place.

For the feature you drive, save:

- `snapshot.txt`: the accessibility snapshot after the proving action, including the resulting heading or control name.
- `result.txt`: the feature id, the entry point you used, the action you took, and the state you observed (heading text, link name, or error text).
- `screen.png`: a screenshot of that same state. `browser_take_screenshot` often writes under the Cursor temp screenshots directory even when `filename` is an absolute path. Copy that file to `.verify/artifacts/<feature-id>/screen.png`.

A passing proof shows the user action and the state after it. A success message alone is not enough. Reload the route, or open the same record from a second link, and record that second view in `result.txt`.

Account and project rows created for the run use the email `verify-<run-id>@example.com`. `<run-id>` is lowercase letters, digits, and hyphens. Deleting that user is the side-effect check in the other direction: after cleanup, doctor is not required to query the row, but `delete-user.mjs` must print `deleted 1 user` when the recipe created one.

## Cleanup

From `my-app`, after evidence is on disk:

```bash
.cursor/skills/verify-amplify/scripts/cleanup.sh verify-<run-id>@example.com
```

Omit the email only when the run created no user. The script kills the pid from `.verify/run/server.pid` and its child processes, then deletes that one user. It removes `.verify/run` and does not remove `.verify/artifacts`.

The delete helper refuses any email that is not `verify-<run-id>@example.com`. Project, task, member, invite, and file rows for that user go away through the foreign keys. It does not delete object-storage bytes. Do not use this run to upload files.

## Helpers

All paths are relative to `my-app`.

- `.cursor/skills/verify-amplify/scripts/launch.sh` starts the server and writes `.verify/run/`.
- `.cursor/skills/verify-amplify/scripts/doctor.sh` checks the instance.
- `.cursor/skills/verify-amplify/scripts/cleanup.sh [verify-<run-id>@example.com]` stops the server and optionally deletes the run user.
- `.cursor/skills/verify-amplify/scripts/delete-user.mjs <email>` deletes one verification user. `cleanup.sh` calls it. Run it directly only to remove a user left behind after a failed run.
