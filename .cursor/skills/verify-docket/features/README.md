# Docket verification map

This directory is the maintained source for verifying Docket's user-facing behavior. Read this index, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch with `.cursor/skills/verify-docket/scripts/launch.sh` from the repo root.
- Read the origin from `.verify/run/origin`. The default is `http://127.0.0.1:3107`.
- Run `.cursor/skills/verify-docket/scripts/doctor.sh` and require `ok`.
- Use a fresh account `verify-<run-id>@example.com` with password `verify-pass-1` and name `Verify <run-id>`. `<run-id>` is lowercase letters, digits, and hyphens.
- The database is shared. One verification run at a time. Never drive a server this skill did not start.
- Sign out first if the browser opens on `Projects`. A cookie from another localhost port is already signed in.

## Driving conventions

- Start every recipe from the baseline unless its preconditions say otherwise.
- Prefer ARIA roles and accessible names. The inputs are labeled by the text wrapped around them: `Name`, `Email`, `Title`, `Description`, `Due`, `Task title`, `Task description`. The password textbox is named `Password At least 8 characters.` Project search is a `searchbox` named `Search projects`.
- The browser viewport is often narrower than 768px. `Sign out` is inside the sidebar. Choose `Open menu` first, then `Sign out`. A click that only focuses a link needs `Enter` to follow it.
- Treat every command as literal.
- Drive the browser with the Cursor IDE browser tools named in the parent skill.
- After a mutation, delete the `verify-<run-id>@example.com` user during cleanup. Leave `.verify/artifacts/` in place.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an accessibility snapshot and a screenshot saved under `.verify/artifacts/<feature-id>/`.
- Mutation proof includes a second view after reload, plus `deleted 1 user` from cleanup when the run created an account.
- Record the feature id and the entry point in `result.txt`.
- Report an unreachable path with the attempted URL and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 and one paragraph, then exactly these H2 sections: `Sub-features`, `How to get to it (user POV)`, `Driving it with the Cursor browser`, `Gotchas`.

## Features

- [Sign up](./sign-up.md) creates an account and lands on the projects page.
- [Log in](./log-in.md) signs an existing account in from the home page.
- [Create a project](./create-project.md) adds a board from the projects page and shows it again after reload.
- [Add a task](./add-task.md) puts a task on the open column of a board.
- [Search projects](./search-projects.md) filters the projects page by title.

Invite links, the archive, members, and file upload are not mapped yet. Do not mark them verified.
