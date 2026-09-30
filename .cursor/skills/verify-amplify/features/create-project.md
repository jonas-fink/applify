# Create a project

Create a project adds a board from the projects page. The new title shows on the project card and in the sidebar after the form is closed, and again after reload.

## Sub-features

- `create-project-open` opens the new-project form.
- `create-project-save` persists a title and description.
- `create-project-cancel` closes the form without adding a title.

## How to get to it (user POV)

- On `/dashboard`, choose the `New project` button in the page toolbar.
- The sidebar control named `New project` only navigates to `/dashboard`. It does not open the form.

## Driving it with the Cursor browser

Preconditions:

- Doctor prints `ok`.
- Signed in as `verify-<run-id>@example.com` on `{origin}/dashboard`.
- No project is titled `Verify board <run-id>`.

- **Open the form.** Choose the toolbar button `New project`. Call `browser_click` with `role` `button` and `name` `New project`. A heading `New project` appears with textboxes `Title`, `Description`, and `Due`.
- **Enter the board.** Fill `Title` with `Verify board <run-id>` and `Description` with `Created during verification`. Leave `Due` empty.
- **Create it.** Choose `Create project`. The button is named `Create project`. The form stays open after a successful create.
- **See it on the page.** Choose the button named `Close`. The page shows a link whose name includes `Verify board <run-id>`, and the sidebar has a link with that same title.
- **Confirm persistence.** Reload `{origin}/dashboard`. The same link is still there.
- **Cancel.** Open `New project` again, fill `Title` with `Discard board <run-id>`, and choose `Close`. Reload. There is no link named `Discard board <run-id>`.
- **Proof.** Save `.verify/artifacts/create-project/snapshot.txt`, `result.txt`, and `screen.png` after the reload. The snapshot includes `Verify board <run-id>` and omits `Discard board <run-id>`.

## Gotchas

- Two controls share the words New project. The form opener is a `button`. The sidebar one is a `link` and only returns to the projects page.
- The popover stays open after create. Close it before treating the card list as the proof.
- Title is required and capped at 100 characters. An empty submit stays on the form.
