# Log in

Log in signs an existing Amplify user in from the home page and opens their projects.

## Sub-features

- `log-in-open` shows the login form.
- `log-in-success` opens Projects for a valid account.
- `log-in-reject` shows `Invalid credentials.` for a wrong password.

## How to get to it (user POV)

- Open `/`.
- On the sign-up page, choose the `Log in` link.
- After a protected page bounce, the app returns to `/`.

## Driving it with the Cursor browser

Preconditions:

- Doctor prints `ok`.
- The browser is signed out. `{origin}/` shows the heading `Log in`.
- The account `verify-<run-id>@example.com` already exists. Create it with the sign-up recipe first when this run has no account.

- **Open the form.** Go to `{origin}/`. The heading reads `Log in`. The email textbox is named `Email`. The password textbox is named `Password At least 8 characters.`
- **Enter the account.** Fill `Email` with `verify-<run-id>@example.com` and `Password` with `verify-pass-1`.
- **Submit.** Choose `Log in`. The heading becomes `Projects`.
- **Reject a bad password.** Sign out, return to `{origin}/`, submit the same email with password `not-the-password`, and read `Invalid credentials.` The heading stays `Log in`.
- **Proof.** Save `.verify/artifacts/log-in/snapshot.txt`, `result.txt`, and `screen.png` from the projects page after a successful submit and a reload of `{origin}/dashboard`.

## Gotchas

- A signed-in visit to `/` redirects to `/dashboard` before the form renders.
- `Password` shorter than 8 characters never reaches the credential check.
- `Invalid credentials.` covers both an unknown email and a wrong password. Use the known run account when you need the success path.
