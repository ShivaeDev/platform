---
"@shivaedev/admin": minor
---

### Breaking

- `adminApp` takes only `screens`. The admin area now brings its own frame with the menu, the title and a way back to the app, on a phone and on a wide screen, in the colours of the app's theme. Take `shell` out of the call and delete your `client/admin/Shell.tsx`. `AdminShellProps` is gone. If your shell held `RoleNamesContext`, put it around your app in the app's own shell.
- `client/JobsMetrics.ts` and `client/UserCell.ts` are gone. Use `client/Figures.ts` for a row of numbers and `client/AdminTable.ts` for a table.
- The pages now use the colors `--primary`, `--primary-foreground` and `--destructive` as well. If your `:root` has no value for one of them, `vite build` stops and names it.

### Changed

- Every admin page has a calmer look: tables that turn into blocks on a phone, times without seconds, and empty pages that say what will show up there.
- The menu starts with Users, goes on with the app's own pages and ends with Errors, Jobs and Sessions.
- A detail page has a link back to its list above the title.
- Your own pages can use the same parts: `client/AdminTable.ts`, `client/Figures.ts`, `client/EmptyState.ts` and `client/AdminSelect.ts`.
