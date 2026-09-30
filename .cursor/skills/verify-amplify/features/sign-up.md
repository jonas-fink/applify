# Sign up

Sign up creates an Amplify account from the public form and opens the projects page for that new user.

## Sub-features

- `sign-up-open` shows the empty registration form.
- `sign-up-create` creates the account and lands on Projects.
- `sign-up-duplicate` rejects an email that already has an account.

## How to get to it (user POV)

- Open `/sign-up`.
- On the login page, choose the `Create one` link.

## Driving it with the Cursor browser

Preconditions:

- Doctor prints `ok`.
- The browser is signed out. `{origin}/sign-up` shows `Create your account`, not `Projects`.
- No user already has the run email. If a previous run left one, delete it with `delete-user.mjs` before starting.

- **Open the form.** Go to `{origin}/sign-up`. Call `browser_navigate` with that URL. The heading reads `Create your account`. The textboxes are named `Name`, `Email`, and `Password`.
- **Enter the account.** Fill `Name` with `Verify <run-id>`, `Email` with `verify-<run-id>@example.com`, and `Password` with `verify-pass-1`. From the snapshot, `browser_fill` the ref of each textbox. The password textbox's accessible name is `Password At least 8 characters.` because the hint sits inside the label.
- **Create the account.** Choose `Create account`. `browser_click` the ref of that button. The button name changes to `Creating…` while the request is in flight. Wait until the URL is `{origin}/dashboard`. The heading reads `Projects`, and the body contains `No projects yet. Create one to open a board and invite your team.`
- **Confirm the session.** Reload `{origin}/dashboard`. Call `browser_navigate` to that URL. The heading is still `Projects`. A cookieless doctor check is unchanged: this proof is the browser session, not curl.
- **Duplicate email.** Sign out with the `Sign out` button, open `{origin}/sign-up` again, submit the same email, and read `A user with this email already exists.` Skip this sub-feature when the run only needs account creation. Say so in `result.txt`.
- **Proof.** Save `.verify/artifacts/sign-up/snapshot.txt`, `result.txt`, and `screen.png` from the projects page after the reload.

## Gotchas

- A signed-in browser never sees this form. `/sign-up` redirects to `/dashboard`.
- If the page becomes a browser error after `Create account`, the server redirected to the deployed `AUTH_URL`. Stop and relaunch. `launch.sh` must export `AUTH_URL` as the verification origin.
- The sidebar link named `New project` is not on this page. It appears only after sign-up.
- `Password` must be at least 8 characters. Shorter input does not submit a valid account.
- The empty-board sentence is the proof that this user has no projects. A projects page that already lists boards belongs to a different account.
