# Search projects

Search projects filters the projects page in the browser. It matches title or description and can show an empty result without deleting anything.

## Sub-features

- `search-match` keeps a project whose title contains the query.
- `search-empty` shows the no-match sentence for a query nothing contains.
- `search-clear` restores the full list when the query is emptied.

## How to get to it (user POV)

- Open `/dashboard`.
- Use the search box labeled `Search projects` above the project cards.

## Driving it with the Cursor browser

Preconditions:

- Doctor prints `ok`.
- Signed in as `verify-<run-id>@example.com`.
- A project titled `Verify board <run-id>` exists, and it is the only project on this account.

- **Open the list.** Go to `{origin}/dashboard`. The heading is `Projects`. The search control is a `searchbox` named `Search projects`.
- **Match.** Fill `Search projects` with `Verify board`. The link `Verify board <run-id>` stays visible.
- **Miss.** Clear the box and fill it with `zzzz-no-such-project`. The page reads `No projects match that search.` The project link is gone.
- **Clear.** Clear the search box. The link `Verify board <run-id>` is back.
- **Proof.** Save `.verify/artifacts/search-projects/snapshot.txt`, `result.txt`, and `screen.png` from the cleared list, and note the miss sentence in `result.txt`.

## Gotchas

- Search does not hit the server. Reloading `/dashboard` clears it. Prove the match and the miss before reload, then prove the cleared list.
- An account with zero projects shows `No projects yet. Create one to open a board and invite your team.` That sentence is not the no-match state.
- The search box placeholder and its accessible name are both `Search projects`.
