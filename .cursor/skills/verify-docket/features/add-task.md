# Add a task

Add a task puts a new card in the open column of a project board. The title is still there after reload.

## Sub-features

- `add-task-compose` shows the composer on the open column.
- `add-task-save` persists a title and optional description.
- `add-task-visible` shows the title in the open column and on the task checkbox name.

## How to get to it (user POV)

- Open a project from `/dashboard` by choosing its title link.
- The composer sits in the column whose heading text is `open`.

## Driving it with the Cursor browser

Preconditions:

- Doctor prints `ok`.
- Signed in as `verify-<run-id>@example.com`.
- A project titled `Verify board <run-id>` exists. Create it with the create-project recipe when it does not.
- That board has no task titled `Verify task <run-id>`.

- **Open the board.** From `{origin}/dashboard`, choose the link named `Verify board <run-id>`. The page heading is that title. A textbox named `Task title` is visible.
- **Enter the task.** Fill `Task title` with `Verify task <run-id>` and `Task description` with `Added during verification`.
- **Add it.** Choose `Add task`. The open column shows the text `Verify task <run-id>`, and a checkbox is named `Mark “Verify task <run-id>” as done` using curly quotes around the title.
- **Confirm persistence.** Reload the board URL. The same title and checkbox name are still in the `open` column.
- **Proof.** Save `.verify/artifacts/add-task/snapshot.txt`, `result.txt`, and `screen.png` after the reload.

## Gotchas

- The column heading text is lowercase `open`, `in progress`, and `done`. A search for `Open` misses it.
- The task card is not a button. The stable control is the checkbox whose name includes the title.
- The composer is only on the `open` column. `in progress` and `done` do not have `Task title`.
- Clicking the card opens a panel. That panel is not required for this proof.
