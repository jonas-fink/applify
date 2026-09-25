# Next steps

Future work on top of the shared boards. Status today is `open | in progress | done` (see `app/lib/definitions.ts` and the check constraints in `db/schema.sql`). The All projects page is `app/dashboard/(overview)/page.tsx`. Membership is `owner | member` in `project_members`, with invite links but no screen to manage people after they join.

## 1. Archive as a fourth status

Add `archived` next to open, in progress, and done.

- Extend the `Status` type, Zod schemas, and the `tasks.status` check constraint. Existing rows stay valid.
- Archiving is a move, same as dragging a card between columns. Owners and members can archive a task and move it back.
- The project board (`app/dashboard/projects/[id]`) keeps only Open, In progress, and Done. Archived tasks do not render there and do not count in the done/total progress on All projects.
- A dedicated archive view lists archived tasks for that project: title, description, due date, who can open the task, and a way to restore it to open, in progress, or done.
- Subtask checklists stay attached to the task. Archiving the parent hides the whole task, including its checklist, from the main board.

## 2. API wrapper for task summaries

Add an authenticated API the app (and later other clients) can call for a project the caller belongs to. It is a read model over tasks, not a second source of truth.

It must see every status, including archived, and answer three questions:

- **Done:** tasks in `done`, plus archived tasks so completed history is not lost when it leaves the board.
- **Current state:** counts and titles for `in progress`, and the overall split across open, in progress, done, and archived.
- **Needs doing:** tasks still `open`, including due dates.

Also return a short summary payload (totals, overdue open tasks, recently completed) so a caller can summarize work without loading the board UI. Membership rules stay the same as the board: no access unless the caller is an owner or member. Do not expose invite tokens.

## 3. Owner controls for team members

On the project, the owner gets a members screen in addition to the invite link.

- List everyone on the project with name, email, and role.
- Remove a member. They lose access to the board, the archive, and the summary API. Tasks they created stay on the project.
- The owner cannot remove themselves or demote the last owner.
- Members can see who is on the project. They cannot remove people or mint invite links.

## 4. Search on All projects

Add a search field on the All projects view (`/dashboard`).

- Filter the projects the current user owns or has joined by title (and description, if present).
- Empty search shows the full list. No matches shows an empty state, not an error.
- Search does not reveal projects the user is not a member of, and it does not surface archived tasks. Those stay on the archive view and in the summary API.
