# Changelog

## 0.59.0 - 2027-01-02

### Breaking

- `client/adminApp.ts`, `client/screenPage.ts` and the other React pieces under `client` are gone. The area comes with `withAdmin`. `tailwind.css` no longer has the variants `data-horizontal:` and `data-vertical:`; write `data-[orientation=horizontal]:`.

## 0.58.11 - 2027-01-02

### Changed

- Update `@shivaedev/client` from 0.14.0 to 0.14.1.
- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.
- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.
- Update `@shivaedev/kit` from 0.10.1 to 0.10.2.
- Update `@shivaedev/mcp` from 0.28.10 to 0.28.11.
- Update `@shivaedev/react` from 0.110.2 to 0.110.3.

## 0.58.10 - 2027-01-02

### Changed

- Update `@shivaedev/access` from 0.11.2 to 0.11.3.
- Update `@shivaedev/client` from 0.13.1 to 0.14.0.
- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/jobs` from 0.69.10 to 0.69.11.
- Update `@shivaedev/kit` from 0.10.0 to 0.10.1.
- Update `@shivaedev/mcp` from 0.28.9 to 0.28.10.
- Update `@shivaedev/react` from 0.110.1 to 0.110.2.
- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.
- Update `@shivaedev/table` from 0.3.4 to 0.4.0.

## 0.58.9 - 2027-01-02

### Changed

- Somebody who has not used the app in the last 90 days has "No activity lately" in place of "Not in 90 days".

## 0.58.8 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.92.0 to 0.92.1.
- Update `@shivaedev/identity` from 0.90.0 to 0.91.0.
- Update `@shivaedev/jobs` from 0.69.8 to 0.69.9.
- Update `@shivaedev/mcp` from 0.28.7 to 0.28.8.
- Update `@shivaedev/react` from 0.109.7 to 0.110.0.
- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.

## 0.58.7 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.1 to 0.11.2.
- Update `@shivaedev/changes` from 0.21.0 to 0.21.1.
- Update `@shivaedev/chart` from 0.3.0 to 0.3.1.
- Update `@shivaedev/client` from 0.11.0 to 0.12.0.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/jobs` from 0.69.7 to 0.69.8.
- Update `@shivaedev/kit` from 0.8.1 to 0.9.0.
- Update `@shivaedev/mcp` from 0.28.6 to 0.28.7.
- Update `@shivaedev/react` from 0.109.6 to 0.109.7.
- Update `@shivaedev/sql` from 0.81.1 to 0.81.2.

## 0.58.6 - 2027-01-01

### Changed

- its `tailwind.css` brings the `computer:` variant, so an app without `react` has it too. An app on `@shivaedev/build` that declares the variant itself deletes that line.

## 0.58.5 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.9.0 to 0.10.0.
- Update `@shivaedev/contract` from 0.90.1 to 0.91.0.
- Update `@shivaedev/identity` from 0.88.1 to 0.89.0.
- Update `@shivaedev/jobs` from 0.69.5 to 0.69.6.
- Update `@shivaedev/kit` from 0.7.2 to 0.8.0.
- Update `@shivaedev/mcp` from 0.28.4 to 0.28.5.
- Update `@shivaedev/react` from 0.109.4 to 0.109.5.
- Update `@shivaedev/sql` from 0.80.1 to 0.81.0.

## 0.58.4 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.0 to 0.11.1.
- Update `@shivaedev/client` from 0.8.1 to 0.9.0.
- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.
- Update `@shivaedev/jobs` from 0.69.4 to 0.69.5.
- Update `@shivaedev/kit` from 0.7.1 to 0.7.2.
- Update `@shivaedev/mcp` from 0.28.3 to 0.28.4.
- Update `@shivaedev/react` from 0.109.3 to 0.109.4.
- Update `@shivaedev/sql` from 0.80.0 to 0.80.1.

## 0.58.3 - 2027-01-01

### Fixed

- The README names the three stylesheets that the pages need.

## 0.58.2 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.7.0 to 0.8.0.
- Update `@shivaedev/contract` from 0.89.0 to 0.89.1.
- Update `@shivaedev/identity` from 0.87.0 to 0.87.1.
- Update `@shivaedev/kit` from 0.6.0 to 0.7.0.
- Update `@shivaedev/mcp` from 0.28.1 to 0.28.2.
- Update `@shivaedev/react` from 0.109.1 to 0.109.2.
- Update `@shivaedev/table` from 0.3.2 to 0.3.3.

## 0.58.1 - 2027-01-01

### Changed

- Update `@shivaedev/changes` from 0.20.1 to 0.21.0.
- Update `@shivaedev/client` from 0.6.0 to 0.7.0.
- Update `@shivaedev/contract` from 0.88.0 to 0.89.0.
- Update `@shivaedev/identity` from 0.86.0 to 0.87.0.
- Update `@shivaedev/jobs` from 0.69.2 to 0.69.3.
- Update `@shivaedev/kit` from 0.5.0 to 0.6.0.
- Update `@shivaedev/mcp` from 0.28.0 to 0.28.1.
- Update `@shivaedev/react` from 0.109.0 to 0.109.1.
- Update `@shivaedev/sql` from 0.79.0 to 0.79.1.

## 0.58.0 - 2027-01-01

### Added

- On Effect UI the admin area needs no setup. An app whose accounts have roles has the ready pages, and a page at `/admin/…` joins them. A page at the address of a ready one takes its place and draws the ready list with `PeopleList(h)` or `ErrorList(h, { beside })`.

### Fixed

- Read the calls of an admin page without comparing it with all of Effect's `RpcGroup`, so that the type check of a large app has room.

### Breaking

- On Effect UI, take `withAdmin`, `adminContracts` and `adminRoutes` out of `src/client`. `pnpm generate` brings them. `roleNames` is gone: a role is shown by its name as words, so `super_admin` is "Super admin".
- On Effect UI, `besideError` is gone. Write a page at `/admin/errors` that draws `ErrorList(h, { beside: AboutError })`.

## 0.57.0 - 2026-12-31

### Added

- The Overview, People and Jobs pages are ready on Effect UI too, and `withAdmin` brings them. They need `@shivaedev/chart` and `@shivaedev/table`, and the stylesheet of each.
- `withAdmin` takes `roleNames`, which gives the roles on the People page other names than their keys.

### Changed

- A question about a person, a session or a job stays open and says what went wrong when its command fails.

### Fixed

- A `space-y-*` keeps its distance around a component of Effect UI too, such as a `Button` between two cards. The stylesheet that the build adds to an app carries this.

### Breaking

- On Effect UI, admin pages are pages with an address below `/admin/`, and `adminArea` and `adminPages` are gone. Spread `adminRoutes` into `Route.union` and `adminContracts` into `connect`, and hand all pages of the app to `withAdmin(api, pages)`.

## 0.56.2 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.6 to 0.10.7.
- Update `@shivaedev/client` from 0.3.0 to 0.4.0.
- Update `@shivaedev/contract` from 0.86.0 to 0.86.1.
- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/identity` from 0.84.1 to 0.85.0.
- Update `@shivaedev/jobs` from 0.69.0 to 0.69.1.
- Update `@shivaedev/kit` from 0.2.0 to 0.3.0.
- Update `@shivaedev/mcp` from 0.27.2 to 0.27.3.
- Update `@shivaedev/react` from 0.108.0 to 0.108.1.
- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.

## 0.56.1 - 2026-12-31

### Changed

- Update `@shivaedev/client` from 0.2.0 to 0.3.0.
- Update `@shivaedev/identity` from 0.84.0 to 0.84.1.
- Update `@shivaedev/mcp` from 0.27.1 to 0.27.2.
- Update `@shivaedev/react` from 0.107.0 to 0.108.0.

## 0.56.0 - 2026-12-31

### Added

- The admin area runs on Effect UI. `adminArea` names its pages and `adminPages` draws them with the menu, and the pages for errors and sessions are ready.

## 0.55.1 - 2026-12-31

### Changed

- `@shivaedev/client` is a peer beside `@shivaedev/react`.

## 0.55.0 - 2026-12-31

### Fixed

- Name the queues that no worker takes jobs from on the Overview, which said "All jobs are fine." when the worker was dead.

### Breaking

- The Jobs page shows the jobs of every registration, so nothing lists queues for it.

## 0.54.8 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.5 to 0.10.6.
- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/jobs` from 0.67.1 to 0.67.2.
- Update `@shivaedev/mcp` from 0.26.4 to 0.26.5.
- Update `@shivaedev/react` from 0.105.4 to 0.105.5.
- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.

## 0.54.7 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/jobs` from 0.67.0 to 0.67.1.
- Update `@shivaedev/mcp` from 0.26.3 to 0.26.4.
- Update `@shivaedev/react` from 0.105.3 to 0.105.4.
- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.

## 0.54.6 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.
- Update `@shivaedev/mcp` from 0.26.2 to 0.26.3.
- Update `@shivaedev/react` from 0.105.2 to 0.105.3.

## 0.54.5 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.
- Update `@shivaedev/mcp` from 0.26.1 to 0.26.2.
- Update `@shivaedev/react` from 0.105.1 to 0.105.2.

## 0.54.4 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.4 to 0.10.5.
- Update `@shivaedev/changes` from 0.20.0 to 0.20.1.
- Update `@shivaedev/contract` from 0.84.1 to 0.84.2.
- Update `@shivaedev/errors` from 0.26.0 to 0.26.1.
- Update `@shivaedev/identity` from 0.78.1 to 0.79.0.
- Update `@shivaedev/jobs` from 0.66.3 to 0.67.0.
- Update `@shivaedev/mcp` from 0.26.0 to 0.26.1.
- Update `@shivaedev/react` from 0.105.0 to 0.105.1.
- Update `@shivaedev/sql` from 0.77.0 to 0.77.1.

## 0.54.3 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.0 to 0.84.1.
- Update `@shivaedev/identity` from 0.78.0 to 0.78.1.
- Update `@shivaedev/mcp` from 0.25.3 to 0.26.0.
- Update `@shivaedev/react` from 0.104.1 to 0.105.0.

## 0.54.2 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.83.0 to 0.84.0.
- Update `@shivaedev/identity` from 0.77.1 to 0.78.0.
- Update `@shivaedev/mcp` from 0.25.2 to 0.25.3.
- Update `@shivaedev/react` from 0.104.0 to 0.104.1.

## 0.54.1 - 2026-12-31

### Changed

- Update `@shivaedev/mcp` from 0.25.1 to 0.25.2.
- Update `@shivaedev/react` from 0.103.3 to 0.104.0.

## 0.54.0 - 2026-12-31

### Added

- `usePages` from `@shivaedev/admin/client/usePages.ts` keeps the place of somebody who goes through the pages of a list, for the `Pager` of an admin page.

## 0.53.6 - 2026-12-28

### Changed

- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.
- Update `@shivaedev/mcp` from 0.24.3 to 0.25.0.
- Update `@shivaedev/react` from 0.103.1 to 0.103.2.

## 0.53.5 - 2026-12-26

### Changed

- Update `@shivaedev/identity` from 0.76.1 to 0.76.2.
- Update `@shivaedev/mcp` from 0.24.2 to 0.24.3.
- Update `@shivaedev/react` from 0.103.0 to 0.103.1.

## 0.53.4 - 2026-12-26

### Changed

- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.
- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.
- Update `@shivaedev/mcp` from 0.24.1 to 0.24.2.
- Update `@shivaedev/react` from 0.102.1 to 0.103.0.

## 0.53.3 - 2026-12-25

### Fixed

- The label of a day in the charts of `/admin` stays on the screen of a phone with large text.

## 0.53.2 - 2026-12-25

### Changed

- Update `@shivaedev/changes` from 0.19.0 to 0.20.0.
- Update `@shivaedev/contract` from 0.81.0 to 0.81.1.
- Update `@shivaedev/identity` from 0.75.0 to 0.76.0.
- Update `@shivaedev/jobs` from 0.66.1 to 0.66.2.
- Update `@shivaedev/mcp` from 0.23.6 to 0.24.0.
- Update `@shivaedev/react` from 0.101.0 to 0.102.0.
- Update `@shivaedev/sql` from 0.75.0 to 0.76.0.

## 0.53.1 - 2026-12-25

### Changed

- Update `@shivaedev/identity` from 0.74.0 to 0.75.0.
- Update `@shivaedev/jobs` from 0.66.0 to 0.66.1.
- Update `@shivaedev/mcp` from 0.23.5 to 0.23.6.
- Update `@shivaedev/react` from 0.100.0 to 0.101.0.
- Update `@shivaedev/sql` from 0.74.0 to 0.75.0.

## 0.53.0 - 2026-12-25

### Added

- The Overview shows how many of the people who joined in the last 90 days came back 1, 4 and 8 weeks later.

### Fixed

- The People page of the admin area shows whoever joined last at the top.
- A failure with a long name no longer makes the Overview wider than a phone, and its name stands there once.

### Breaking

- `adminPages(…).handlers` no longer brings the permission checks of its pages, because the host does. Only a server without `webHost` that calls `adminPages` itself is affected: provide `permissionLayer(YourPermission)` from `@shivaedev/identity/server/permissionLayer.ts` beside the handlers.

## 0.52.0 - 2026-12-25

### Changed

- The Jobs page no longer shows the total of a queue, which also counted finished jobs. Its figures for a queue refresh together with the health above them.

### Breaking

- `adminScreen` takes the screen's components directly instead of a function that returns them. Before: `adminScreen(page, () => ({ component: View }))`. After: `adminScreen(page, { component: View })`. A view gets its client with `useClient(page.contract)`.
- `client/SessionsView.tsx` replaces `client/SessionsView.ts` and `client/SignedInSessions.tsx`. It takes no props, reads the sessions itself and signs out a person who ends their own session.
- The Jobs page and `list_failed_jobs` read every figure with the operation `health`. The operation `counts`, `QueueCounts`, `jobsKeys.counts` and `RegisteredQueues.counts` are gone; a queue's figures are in `health().jobs`.

## 0.51.0 - 2026-12-25

### Added

- A tap on a queue under "Jobs that need attention" opens that queue, and Jobs opens on the first queue with a failed job.
- The list of failed jobs shows when each job failed and the innermost cause. The detail of a job scrolls into view when it opens.

### Changed

- Errors shows the innermost cause first, then the app's own stack frames, and folds the rest away under "Everything". The Jobs page says "Kept copies", "Contents" and "Tries" instead of "Dead-lettered", "Payload" and "Retry count / limit".
- The lists of what people use name the area first, as in "Notes, create".

## 0.50.8 - 2026-12-25

### Changed

- Update `@shivaedev/jobs` from 0.63.0 to 0.63.1.
- Update `@shivaedev/mcp` from 0.23.1 to 0.23.2.
- Update `@shivaedev/react` from 0.96.0 to 0.97.0.

## 0.50.7 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.2 to 0.72.3.
- Update `@shivaedev/mcp` from 0.23.0 to 0.23.1.
- Update `@shivaedev/react` from 0.95.0 to 0.96.0.

## 0.50.6 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.1 to 0.72.2.
- Update `@shivaedev/mcp` from 0.22.4 to 0.23.0.
- Update `@shivaedev/react` from 0.94.1 to 0.95.0.

## 0.50.5 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.
- Update `@shivaedev/mcp` from 0.22.3 to 0.22.4.
- Update `@shivaedev/react` from 0.94.0 to 0.94.1.

## 0.50.4 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.71.3 to 0.72.0.
- Update `@shivaedev/mcp` from 0.22.2 to 0.22.3.
- Update `@shivaedev/react` from 0.93.2 to 0.94.0.

## 0.50.3 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.71.2 to 0.71.3.
- Update `@shivaedev/jobs` from 0.62.9 to 0.63.0.
- Update `@shivaedev/mcp` from 0.22.1 to 0.22.2.
- Update `@shivaedev/react` from 0.93.1 to 0.93.2.

## 0.50.2 - 2026-12-24

### Fixed

- The question before a person is deleted stays above the phone's lower bar.

## 0.50.1 - 2026-12-24

### Changed

- Update `@shivaedev/contract` from 0.78.0 to 0.79.0.
- Update `@shivaedev/identity` from 0.71.0 to 0.71.1.
- Update `@shivaedev/jobs` from 0.62.7 to 0.62.8.
- Update `@shivaedev/mcp` from 0.21.1 to 0.22.0.
- Update `@shivaedev/react` from 0.92.0 to 0.93.0.
- Update `@shivaedev/sql` from 0.71.0 to 0.72.0.

## 0.50.0 - 2026-12-24

### Added

- Overview in the admin area lists which phones asked for a newer page in the last 7 days, such as "Android 8, page of 2026-12-24", without naming anybody. Installed apps take part from their next page on, without a store build.

## 0.49.0 - 2026-12-24

### Added

- An assistant that an admin connects can read the app's errors and failed jobs. Add `...adminTools` from `@shivaedev/admin/server/adminTools.ts` to the `audiences` of your MCP endpoint. The tools need `ReadErrors` and `ReadJobs`, only read, and do not exist for anybody else.

### Changed

- An error that returns after seven days without it is mailed again. Until now, one that stood on the Errors page was never mailed a second time.
- Each administration page has its own name in the browser tab, such as "Errors · Notes".

### Fixed

- A tap on a day of a chart shows its number on a phone.
- Escape cancels the question before a session is ended or a person is deleted, and cancelling puts the focus back on the button that asked.

## 0.48.0 - 2026-12-24

### Added

- Guests are not among the people, the sessions, the new people or what is used. A number from `countUsage` includes them without naming anybody.

## 0.47.1 - 2026-12-24

### Changed

- Update `@shivaedev/react` from 0.89.1 to 0.90.0.

## 0.47.0 - 2026-12-24

### Added

- The admin area starts with an Overview for everybody with the new `ReadUsage` permission (`usage.read`): how many people came today, in 7 and in 30 days, how many are new, a chart by day, what they use most and least, who uses most, the numbers the app counts itself, the latest errors and the jobs that failed. Give `ReadUsage` from `@shivaedev/admin/permissions.ts` to the roles that may see it.
- Each person has a page at `/admin/users/<id>` with what they use by day and by feature, never with content.

### Changed

- Every admin page has a calmer look: tables that turn into blocks on a phone, times without seconds, and empty pages that say what will show up there.
- The menu starts with Users, goes on with the app's own pages and ends with Errors, Jobs and Sessions.
- A detail page has a link back to its list above the title.
- Your own pages can use the same parts: `client/AdminTable.ts`, `client/Figures.ts`, `client/EmptyState.ts` and `client/AdminSelect.ts`.

### Breaking

- `adminApp` takes only `screens`. The admin area now brings its own frame with the menu, the title and a way back to the app, on a phone and on a wide screen, in the colours of the app's theme. Take `shell` out of the call and delete your `client/admin/Shell.tsx`. `AdminShellProps` is gone. If your shell held `RoleNamesContext`, put it around your app in the app's own shell.
- `client/JobsMetrics.ts` and `client/UserCell.ts` are gone. Use `client/Figures.ts` for a row of numbers and `client/AdminTable.ts` for a table.
- The pages now use the colors `--primary`, `--primary-foreground` and `--destructive` as well. If your `:root` has no value for one of them, `vite build` stops and names it.
- The Users page is called People, and choosing a role and deleting an account moved from the list to the person's page. The address stays. If you show the list your way, `UsersPage` now has a `detail` screen too: pass `{ component, detail: { component } }` to `adminScreen`. `UsersList` no longer holds `canChangeRoles`, `canDeleteUsers`, `roles` and `viewerId`; the new query `person` answers what the viewer may do.
- An app whose own permission is named `usage.read` replaces it with `ReadUsage`.

## 0.46.0 - 2026-12-24

### Added

- a screen's `besideError` component shows under each error of the Errors page and gets that error's id. `errorOfRequest` finds the error of a request.

## 0.45.0 - 2026-12-24

### Added

- `server/usage/tables.ts` and `server/usage/record.ts` hold the tables and the write that the host uses.

## 0.44.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.66.0 to 0.67.0.
- Update `@shivaedev/react` from 0.88.0 to 0.88.1.

## 0.44.0 - 2026-12-23

### Added

- An Errors page at `/admin/errors` lists what fails in the app, with how often, when first and last, and the latest reason. Give `ReadErrors` from `@shivaedev/admin/permissions.ts` to the roles that may see it. **Repaired** takes an error off the page.

### Changed

- `/admin` opens on Errors, instead of Jobs, for everybody whose role has `errors.read`.

## 0.43.0 - 2026-12-23

### Changed

- the sessions page signs out with the `auth` that your app gives to `SessionApp`, no longer with the one in the route context.

### Breaking

- `UsersView` and `JobsView` take no `api` and get their client themselves. Render them inside the app without props; `UsersViewProps`, `JobsViewProps` and `JobsViewClient` are gone, and `AdminJob` comes from `@shivaedev/admin/client/AdminJob.ts`.

## 0.42.1 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.2 to 0.75.3.
- Update `@shivaedev/identity` from 0.64.2 to 0.64.3.
- Update `@shivaedev/jobs` from 0.62.2 to 0.62.3.
- Update `@shivaedev/react` from 0.86.2 to 0.86.3.

## 0.42.0 - 2026-12-23

### Added

- The list of queues on the Jobs page says how many jobs of each queue failed, as in "Send invoice (2 failed)", so nobody opens every queue to find a failure.

## 0.41.3 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.17.0 to 0.18.0.
- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.
- Update `@shivaedev/jobs` from 0.62.0 to 0.62.1.
- Update `@shivaedev/react` from 0.86.0 to 0.86.1.

## 0.41.2 - 2026-12-23

### Changed

- Update `@shivaedev/access` from 0.9.0 to 0.10.0.
- Update `@shivaedev/changes` from 0.16.0 to 0.17.0.
- Update `@shivaedev/contract` from 0.74.0 to 0.75.0.
- Update `@shivaedev/identity` from 0.63.1 to 0.64.0.
- Update `@shivaedev/jobs` from 0.61.0 to 0.62.0.
- Update `@shivaedev/react` from 0.85.1 to 0.86.0.

## 0.41.1 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.63.0 to 0.63.1.
- Update `@shivaedev/react` from 0.85.0 to 0.85.1.

## 0.41.0 - 2026-12-23

### Added

- An `adminScreen(UsersPage, ...)` of your own takes the place of the ready screen for that page. To show other names for roles, put `RoleNamesContext` around the pages in your admin shell.

### Changed

- When the last such person cannot be deleted, the Users page says "The last user who can manage users cannot be deleted. Give another user the same role first."

### Breaking

- The admin menu is in the order of the pages' addresses, no longer in the order of the features, and `/admin` opens the first page of it that the person may see.
- `adminApp` takes `screens` in place of `modules`. Pass it `adminScreens` from `#generated/client/adminScreens.ts`, and export every `adminScreen(...)`.
- `adminApp` adds the ready Jobs, Users and Sessions pages itself. Delete your own screens around `JobsView`, `UsersView` and `SessionsView`, and write `adminApp({ screens: adminScreens, shell: AdminShell })`. The sessions screen signs out a person who ends their own session.
- `pgBossQueues` is gone, and so is its list of queues. An app whose description names `jobs` and an `auth` with roles needs nothing in its place: delete the jobs service that you made for the page. An app with its own host writes `services: RegisteredQueues.layer` from `@shivaedev/admin/server/RegisteredQueues.ts` in the registration that lists `Jobs`, and provides the queues with `Layer.succeed(AppQueues, [SendWelcome])` from `@shivaedev/admin/server/AppQueues.ts`.

## 0.40.0 - 2026-12-23

### Added

- `tailwind.css` holds the `--color-*` names of the ready admin pages and of stock shadcn components, the variants `dark`, `data-horizontal` and `data-vertical`, and the `@source` of the ready pages.

### Fixed

- Somebody whose session ended and who opens a bookmark under `/admin` now gets the sign-in page and then the page of the bookmark, instead of an empty page.

### Breaking

- An address under `/admin` now gets the app's page with 200 like every other address of the app, and the browser shows sign-in, "not found" or the page. `adminDocuments`, the `documents` of `adminPages` and the type `AdminDocuments` are gone. The server still refuses every request of a page to a caller without the page's permission. Delete tests that expect 401, 403 or 404 for a page under `/admin`.
- the Jobs page shows a queue under its own name, written in words: `send-reminder` is "Send reminder". Stories that read the old labels there take the new text.
- An admin page is a module and a screen. `adminPage`, `serveAdminPage` and the types `AdminPage` and `ServedAdminPage` are gone, and so is the page file. Name the permission on the module with `middleware: permissionMiddleware(ReadStatistics)`, list the module itself in the registration, as in `admin: [Statistics]`, and move the address and the title into the screen: `adminScreen({ contract: Statistics, path: "/admin/notes", title: "Note statistics" }, (client) => ({ component }))`, where `Statistics` is the generated contract. The fields of `route` are now fields of the page itself, `detail` included. A module that asks for no permission is refused by TypeScript and stops the start of the server.
- `UsersPage`, `JobsPage` and `SessionsPage` hold `contract`, `path` and `title`. Their classes `UsersPermission` and `JobsPermission` are gone; use the permissions `ReadUsers` and `ReadJobs`.

## 0.39.0 - 2026-12-22

### Added

- the Jobs page's `admin.jobs.queues` query returns each queue that `pgBossQueues` was given, with its name, label, subject columns and whether it is a schedule. `admin.users.list` also returns the app's `roles`.

### Changed

- the jobs page reads again by itself while pg-boss is away, because `JobsUnavailable` is a transient failure.
- The retry command no longer decodes the job's payload, so an operator can retry a failed job whose payload does not match the queue's Schema.

### Fixed

- A failed job whose payload no longer fits its queue no longer hides the queue's other jobs. The jobs page lists it with its failure and says that the payload no longer fits.

### Breaking

- `JobsView` and `UsersView` take only `api`, the page's client. The server says which queues, schedules and roles there are.
  - Write `<JobsView api={jobs} />`, and delete `queues`, `schedules` and the lists in the browser that fed them. The view now shows the `label` and `subject` columns of the definitions you pass to `pgBossQueues`, so put yours there. **Run now** appears for every schedule among them, for people whose role grants `RetryJobs`.
  - Write `<UsersView api={users} />`, and delete `roles`, `list`, `deleteUser` and `changeRole` with the action you made for it. `RoleNamesContext` still gives the roles their names.
- `data` of `JobsRow` and `JobsDeadLetter`, and of the jobs that `RegisteredQueues` returns, is an `Option`. Read the payload with `Option.match(row.data, …)`; `None` means that the stored payload no longer fits the queue's Schema.
- `JobsPage` and its module `Jobs` retry a failed job and run a schedule now, and `JobsPageWithRetry` and `JobsWithRetry` are gone.
  - If your app uses `JobsPageWithRetry`, import `JobsPage` from `@shivaedev/admin/jobs/Page.ts` and `Jobs` from `@shivaedev/admin/Jobs.ts`.
  - Remove `retry` and `runScheduleNow` from `JobsView`. The view takes both from `api`.
  - If your app used `JobsPage`, nobody loses a button and nobody gets one until a role grants `RetryJobs`. To show **Retry job** and **Run now** to a role's people, add it to the role: `role("admin", [ReadJobs, RetryJobs])`, with `RetryJobs` from `@shivaedev/admin/permissions.ts`.
  - Render `JobsView` inside `SessionApp` or a `PermissionBoundary`, from which it reads what the viewer may do.
- `pgBossQueues` also requires the `PgBoss` client. Where a Layer provides `pgBossLayer(...)` to the jobs service with `Layer.provide`, write `Layer.provideMerge`.

## 0.38.0 - 2026-12-22

### Fixed

- The users page shows why the newest action failed. A failed deletion no longer hides the reason of a role change that fails after it.

### Breaking

- `adminApp` no longer takes `roleNames`. Before, an app wrote `adminApp({ modules, roleNames, shell })`. Now it writes `adminApp({ modules, shell })` and puts `<RoleNamesContext.Provider value={roleNames}>` from `@shivaedev/admin/client/RoleNamesContext.ts` around its `UsersView`. An app that never passed `roleNames` changes nothing.

## 0.37.6 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.
- Update `@shivaedev/react` from 0.81.3 to 0.81.4.

## 0.37.5 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.57.1 to 0.58.0.
- Update `@shivaedev/jobs` from 0.56.0 to 0.57.0.
- Update `@shivaedev/react` from 0.81.2 to 0.81.3.

## 0.37.4 - 2026-12-22

### Changed

- Update `@shivaedev/contract` from 0.69.2 to 0.70.0.
- Update `@shivaedev/identity` from 0.57.0 to 0.57.1.
- Update `@shivaedev/jobs` from 0.55.0 to 0.56.0.
- Update `@shivaedev/react` from 0.81.1 to 0.81.2.

## 0.37.3 - 2026-12-22

### Changed

- Update `@shivaedev/access` from 0.8.2 to 0.8.3.
- Update `@shivaedev/changes` from 0.15.0 to 0.15.1.
- Update `@shivaedev/contract` from 0.69.1 to 0.69.2.
- Update `@shivaedev/errors` from 0.22.0 to 0.22.1.
- Update `@shivaedev/identity` from 0.56.1 to 0.57.0.
- Update `@shivaedev/jobs` from 0.54.0 to 0.55.0.
- Update `@shivaedev/react` from 0.81.0 to 0.81.1.

## 0.37.2 - 2026-12-21

### Changed

- Update `@shivaedev/react` from 0.80.1 to 0.81.0.

## 0.37.1 - 2026-12-21

### Changed

- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.
- Update `@shivaedev/react` from 0.80.0 to 0.80.1.

## 0.37.0 - 2026-12-21

### Added

- `adminApp({ modules, shell, roleNames })` from `client/adminApp.ts` takes a display name per role. The Users page shows it in the role cell and the role select, and a role without one shows its key.

### Changed

- the role change and deletion logs name the changed user as `targetId` instead of `userId`, so a log query that read `userId` reads `targetId`. They keep the role given. `admin.users.changeRole` and `admin.users.delete` mark their `userId` sensitive, as their `LastRoleAssigner` failure's `userId` now is.

## 0.36.9 - 2026-12-16

### Changed

- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.
- Update `@shivaedev/react` from 0.79.1 to 0.79.2.

## 0.36.8 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.
- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.
- Update `@shivaedev/react` from 0.79.0 to 0.79.1.

## 0.36.7 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.67.0 to 0.68.0.
- Update `@shivaedev/identity` from 0.55.5 to 0.55.6.
- Update `@shivaedev/react` from 0.78.1 to 0.79.0.

## 0.36.6 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.4 to 0.55.5.
- Update `@shivaedev/react` from 0.78.0 to 0.78.1.

## 0.36.5 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.3 to 0.55.4.
- Update `@shivaedev/react` from 0.77.0 to 0.78.0.

## 0.36.4 - 2026-12-14

### Changed

- Update `@shivaedev/contract` from 0.66.3 to 0.67.0.
- Update `@shivaedev/identity` from 0.55.2 to 0.55.3.
- Update `@shivaedev/react` from 0.76.0 to 0.77.0.

## 0.36.3 - 2026-12-14

### Changed

- Update `@shivaedev/react` from 0.75.0 to 0.76.0.

## 0.36.2 - 2026-12-14

### Fixed

- the Users page no longer tells a viewer who cannot assign roles that a permission is missing. It shows each role as text, as before.
- the README names the folder that holds the views' Tailwind classes. An app whose stylesheet has `@source "../../node_modules/@shivaedev/admin/src/client/adapters";` changes it to `@source "../../node_modules/@shivaedev/admin/src/client";`, or the Users, Sessions and Jobs tables keep their narrow layout on wide screens.

## 0.36.1 - 2026-12-13

### Changed

- Update `@shivaedev/access` from 0.8.0 to 0.8.1.
- Update `@shivaedev/contract` from 0.66.2 to 0.66.3.
- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/identity` from 0.55.0 to 0.55.1.
- Update `@shivaedev/jobs` from 0.53.0 to 0.53.1.
- Update `@shivaedev/react` from 0.74.0 to 0.74.1.

## 0.36.0 - 2026-12-10

### Added

- `useAdminNavigation()` from `@shivaedev/admin/client/adminApp.ts` returns the admin pages the viewer may open, as `AdminNavigation` entries in module order, from anywhere in the app. It reads them from the router the app mounts, so a member screen that links into the admin area no longer imports the area and its generated module list. In an app that mounts no admin area it returns no entries.

### Breaking

- `adminApp({ modules, shell })` returns the admin area's `ClientModule` itself, and `adminArea.useNavigation()` and the `AdminArea` type are removed. To migrate, write `export const adminModule = adminApp({ modules, shell: AdminShell });`, pass `adminModule` where you passed `adminArea.module` (`clientApp([...modules, adminModule])`), and replace each `adminArea.useNavigation()` with `useAdminNavigation()` imported from `@shivaedev/admin/client/adminApp.ts`, dropping the member file's import of the area.

## 0.35.0 - 2026-12-10

### Fixed

- `adminArea.module` from `adminApp` is a `ClientModule` with no shell query, so adding it to `clientApp` keeps the type of the app's own shell query, and `useShellQuery()` no longer falls back to the generic `ShellQuery`.
- each admin page path and detail path is its own route in the router's tree, so a typed link to an admin page asks only for its own path's params: `<Link to="/admin/spaces">` no longer requires `params: { spaceId }` because another page has the detail `/admin/spaces/$spaceId`.

## 0.34.0 - 2026-12-10

### Added

- each client module lists its admin screens, `adminScreen(page, (client, connection) => routes)` values, in its `admin` part, and `adminApp({ modules, shell })` from `@shivaedev/admin/client/adminApp.ts` collects them into the application's admin area in the browser: it mounts each page and detail route under the app's shell, guards each with the page's permission, sends `/admin` to the first page the viewer may open and passes the shell `AdminShellProps` with the permitted `pages`, in module order and then each module's list order, and the current `title`. Add `adminArea.module` to `clientApp`; `adminArea.useNavigation()` returns the permitted pages outside the area.
- `serveAdminPage(page, module)` from `@shivaedev/admin/server/serveAdminPage.ts` serves one page from its module, and `adminPages(...served)` from `@shivaedev/admin/server/adminPages.ts` collects served pages into `{ documents, group, handlers, pages }`.

### Breaking

- a page has no `id`; its path, which must sit under `/admin/`, is its identity. Remove `id` from every `adminPage` call. A detail route is now `detail: { path, title }`: replace `detail: "/admin/jobs/$id"` with `detail: { path: "/admin/jobs/$id", title: "Job" }`.
- `adminRegistry`, `mergeAdminRegistries` (`registry.ts`), `registerAdmin`, `mergeAdminRegistrations` and `adminPermissionGuard` are removed. In each server registration, replace `admin: registerAdmin(adminRegistry(JobsPage, UsersPage), { jobs: Jobs, users: Users })` with `admin: [serveAdminPage(JobsPage, Jobs), serveAdminPage(UsersPage, Users)]`. A custom host replaces `mergeAdminRegistrations(...)` with `adminPages(...served)` and serves its `group`, `handlers` and `documents`.
- `adminDocuments(pages)` is now a global HTTP middleware that guards whichever route serves the documents, rather than wrapping a document handler; `appHost` mounts it from `admin`. Delete the application's own `adminDocuments(registration, handler)` route and pass `admin: modules.admin` to `appHost` (spreading `modules` does this). `/admin` and `/admin/` now open for a viewer holding any page's permission instead of the first page's.
- every app, Work Apps included, migrates with the steps above: on the server, each module's `admin` becomes its `serveAdminPage` list and the host takes `admin: modules.admin`; in the browser, each client module's `admin` part becomes a list of `adminScreen` values given as `clientModule`'s third argument, and one `adminApp({ modules, shell })` where the app composes its client collects them with the app's shell; an app that generates its module list keeps generating it, because adding or removing a module adds or removes its screens. The starter in `examples/starter` (`src/client/admin/area.ts`, `src/client/admin/foundationModule.tsx`, `src/modules/notes/client/module.tsx`, `src/server/admin/foundationRegistration.ts`) shows the result.

## 0.33.4 - 2026-12-09

### Changed

- Update `@shivaedev/react` from 0.72.0 to 0.73.0.

## 0.33.3 - 2026-12-09

### Changed

- Update `@shivaedev/react` from 0.71.0 to 0.72.0.

## 0.33.2 - 2026-12-09

### Changed

- Update `@shivaedev/access` from 0.7.7 to 0.8.0.
- Update `@shivaedev/contract` from 0.66.1 to 0.66.2.
- Update `@shivaedev/errors` from 0.20.0 to 0.21.0.
- Update `@shivaedev/identity` from 0.53.1 to 0.54.0.
- Update `@shivaedev/jobs` from 0.52.1 to 0.53.0.
- Update `@shivaedev/react` from 0.70.0 to 0.71.0.

## 0.33.1 - 2026-12-08

### Changed

- Update `@shivaedev/contract` from 0.66.0 to 0.66.1.
- Update `@shivaedev/identity` from 0.53.0 to 0.53.1.
- Update `@shivaedev/react` from 0.69.0 to 0.70.0.

## 0.33.0 - 2026-12-08

### Breaking

- the Jobs and Sessions views no longer answer a refused read with their own "Permission required" alert. Inside `PermissionBoundary` the refusal renders the router's not-found page; outside it, the views show the shared refusal wording. Migration: drop any test or copy that looked for those alerts.

## 0.32.1 - 2026-12-08

### Changed

- Update `@shivaedev/contract` from 0.64.0 to 0.65.0.
- Update `@shivaedev/identity` from 0.51.0 to 0.52.0.
- Update `@shivaedev/react` from 0.67.0 to 0.68.0.

## 0.32.0 - 2026-12-08

### Breaking

- `client/timestampText.ts`: `DateDisplay` is removed and `timestampText(time)` takes no second argument; it writes the time in the runtime's locale and time zone. Drop the argument.
- `client/UsersView.ts`: `UsersViewProps` no longer has `locale`, `timeZone` or `roleLabels`; times show in the browser's locale and time zone, and the role cell and role select show each role's key. Delete the three props.
- `client/SessionsView.ts`: `SessionsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.
- `client/JobsView.ts`: `JobsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.

## 0.31.2 - 2026-12-08

### Changed

- Update `@shivaedev/changes` from 0.14.4 to 0.15.0.
- Update `@shivaedev/contract` from 0.63.0 to 0.63.1.
- Update `@shivaedev/identity` from 0.49.0 to 0.50.0.
- Update `@shivaedev/jobs` from 0.50.0 to 0.51.0.
- Update `@shivaedev/react` from 0.65.0 to 0.66.0.

## 0.31.1 - 2026-12-08

### Changed

- Update `@shivaedev/access` from 0.7.4 to 0.7.5.
- Update `@shivaedev/contract` from 0.62.0 to 0.63.0.
- Update `@shivaedev/errors` from 0.17.0 to 0.18.0.
- Update `@shivaedev/identity` from 0.48.0 to 0.49.0.
- Update `@shivaedev/jobs` from 0.49.2 to 0.50.0.
- Update `@shivaedev/react` from 0.64.0 to 0.65.0.

## 0.31.0 - 2026-12-07

### Added

- the Users page's `admin.users.delete({ userId })` command requires `DeleteUsers`, refuses a caller's own id with `Forbidden`, and logs `User deleted` with actor id, target id and timestamp. `UsersView` shows a Delete button on every row but the viewer's own to callers with `DeleteUsers`, confirms in the page, and shows the reason for `LastRoleAssigner`, `Forbidden` and `NotFound`. `admin.users.list` also returns `canDeleteUsers` and `viewerId`. `deleteUser(input)` from `@shivaedev/admin/server/users.ts` runs the same check on the server.
- `UsersView` shows a user's username under their name, and takes `roleLabels`, a partial record of display names per role, in the role cell and the role select. A role without a label shows its key.

### Breaking

- the `Users` module requires identity's `AccountDeletion`. Provide `accountDeletion(AppAuth)` from `@shivaedev/identity/server/better-auth/accountDeletion.ts` in the users registration's `services`; a host whose `Account` registration already provides it needs nothing more. `UsersView` takes a required `deleteUser` prop: pass the page's bound command, `deleteUser={users.delete}`.

## 0.30.11 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.46.0 to 0.47.0.
- Update `@shivaedev/jobs` from 0.49.0 to 0.49.1.
- Update `@shivaedev/react` from 0.62.0 to 0.63.0.

## 0.30.10 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.30.9 - 2026-12-07

### Changed

- Update `@shivaedev/changes` from 0.14.2 to 0.14.3.
- Update `@shivaedev/contract` from 0.60.0 to 0.61.0.
- Update `@shivaedev/identity` from 0.45.3 to 0.45.4.
- Update `@shivaedev/jobs` from 0.48.1 to 0.48.2.
- Update `@shivaedev/react` from 0.61.1 to 0.61.2.

## 0.30.8 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.45.2 to 0.45.3.
- Update `@shivaedev/jobs` from 0.48.0 to 0.48.1.
- Update `@shivaedev/react` from 0.61.0 to 0.61.1.

## 0.30.7 - 2026-12-07

### Changed

- Update `@shivaedev/access` from 0.7.3 to 0.7.4.
- Update `@shivaedev/contract` from 0.59.4 to 0.60.0.
- Update `@shivaedev/errors` from 0.16.0 to 0.17.0.
- Update `@shivaedev/identity` from 0.45.1 to 0.45.2.
- Update `@shivaedev/jobs` from 0.47.0 to 0.48.0.
- Update `@shivaedev/react` from 0.60.5 to 0.61.0.

## 0.30.6 - 2026-12-07

### Changed

- Update `@shivaedev/access` from 0.7.2 to 0.7.3.
- Update `@shivaedev/contract` from 0.59.3 to 0.59.4.
- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.
- Update `@shivaedev/identity` from 0.45.0 to 0.45.1.
- Update `@shivaedev/jobs` from 0.46.2 to 0.47.0.
- Update `@shivaedev/react` from 0.60.4 to 0.60.5.

## 0.30.5 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.44.5 to 0.45.0.
- Update `@shivaedev/jobs` from 0.46.1 to 0.46.2.
- Update `@shivaedev/react` from 0.60.3 to 0.60.4.

## 0.30.4 - 2026-12-06

### Changed

- Update `@shivaedev/access` from 0.7.1 to 0.7.2.
- Update `@shivaedev/changes` from 0.14.1 to 0.14.2.
- Update `@shivaedev/contract` from 0.59.2 to 0.59.3.
- Update `@shivaedev/errors` from 0.15.0 to 0.15.1.
- Update `@shivaedev/identity` from 0.44.4 to 0.44.5.
- Update `@shivaedev/jobs` from 0.46.0 to 0.46.1.
- Update `@shivaedev/react` from 0.60.2 to 0.60.3.

## 0.30.3 - 2026-11-22

### Changed

- Update `@shivaedev/contract` from 0.59.1 to 0.59.2.
- Update `@shivaedev/identity` from 0.44.3 to 0.44.4.
- Update `@shivaedev/react` from 0.60.1 to 0.60.2.

## 0.30.2 - 2026-11-22

### Changed

- Update `@shivaedev/react` from 0.60.0 to 0.60.1.

## 0.30.1 - 2026-11-22

### Changed

- Update `@shivaedev/react` from 0.59.6 to 0.60.0.

## 0.30.0 - 2026-11-22

### Added

- the Jobs page gains an `admin.jobs.running` query on both `JobsPage` and `JobsPageWithRetry`, returning `JobsRunning` entries from `@shivaedev/admin/jobs/Running.ts`. `JobsView` shows them under a Running tab beside Failed and Dead-lettered, with each job's queue, ID, attempt, start time, deadline and time left, `past deadline` once the deadline has passed and `No running jobs.` when nothing runs. A bound retry or run-now also refreshes the running listing.

### Breaking

- `JobsViewClient` from `@shivaedev/admin/client/jobsTypes.ts` now requires a `running` query. A custom client passed to `JobsView` adds `running` taking `{ queue, limit, cursor? }` and returning `{ jobs: readonly JobsRunning[], next: Option<string> }`; the Jobs page contract's bound client already has it.
- `RegisteredQueues` from `@shivaedev/admin/server/RegisteredQueues.ts` now requires `activeJobs(queue, { limit, cursor? })`, returning `JobPage<ActiveJob>` with the same failures as `failedJobs`. An application that provides its own `RegisteredQueues` Layer adds it; `pgBossQueues` already does.

## 0.29.11 - 2026-11-22

### Changed

- Update `@shivaedev/react` from 0.59.4 to 0.59.5.

## 0.29.10 - 2026-11-21

### Changed

- Update `@shivaedev/access` from 0.7.0 to 0.7.1.
- Update `@shivaedev/contract` from 0.59.0 to 0.59.1.
- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/identity` from 0.44.1 to 0.44.2.
- Update `@shivaedev/jobs` from 0.45.0 to 0.45.1.
- Update `@shivaedev/react` from 0.59.3 to 0.59.4.

## 0.29.9 - 2026-11-21

### Changed

- Update `@shivaedev/jobs` from 0.44.1 to 0.45.0.

## 0.29.8 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.58.0 to 0.59.0.
- Update `@shivaedev/identity` from 0.44.0 to 0.44.1.
- Update `@shivaedev/react` from 0.59.2 to 0.59.3.

## 0.29.7 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.43.0 to 0.44.0.
- Update `@shivaedev/react` from 0.59.1 to 0.59.2.

## 0.29.6 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.42.0 to 0.43.0.
- Update `@shivaedev/react` from 0.59.0 to 0.59.1.

## 0.29.5 - 2026-11-21

### Changed

- Update `@shivaedev/react` from 0.58.1 to 0.59.0.

## 0.29.4 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.41.0 to 0.42.0.
- Update `@shivaedev/react` from 0.58.0 to 0.58.1.

## 0.29.3 - 2026-11-21

### Changed

- the Jobs, Sessions and Users views show a failed load through `QueryView`, so the application's notice host words outages and the server's message words shared rejections, with a Retry, in place of each view's own "Could not load" sentence. A jobs panel no longer hides its content or words a `Forbidden` refusal itself; the Jobs and Sessions pages still show their permission screens.

## 0.29.2 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.39.0 to 0.40.0.
- Update `@shivaedev/jobs` from 0.44.0 to 0.44.1.
- Update `@shivaedev/react` from 0.57.0 to 0.57.1.

## 0.29.1 - 2026-11-21

### Fixed

- the document guard of `adminDocuments` and `adminPermissionGuard` recognise TanStack's brace parameters (`{$id}`, `{-$id}`) and parameters in a page's `path`, not only `$id` in its `detail`: each matches any one non-empty segment, so `/admin/invoices/42` needs the permission of a page whose detail is `/admin/invoices/{$invoiceId}`, and `/admin/teams/blue/members` that of a page whose path is `/admin/teams/$team/members`. React's root guard matches pages by the same rules.

## 0.29.0 - 2026-11-21

### Breaking

- `registerAdmin` takes each page's defined module by page id instead of a handler Layer, and serves the page from that module under the page's permission, so the host takes an admin query's live keys and an admin command's `invalidates` from the module rather than from the generated browser contract. In the starter's notes statistics registration, `registerAdmin(Admin, { "note-statistics": moduleHandlers(Statistics) })` becomes `registerAdmin(Admin, { "note-statistics": Statistics })`, and the `moduleHandlers` import goes. The built-in pages register the same way: `jobs: Jobs`, `users: Users` and `sessions: Sessions`.
- a page's operations reach the host only through its module, so a page over a hand-written `contract(...)` no longer registers. Before, a page declared `const Totals = query("totals", { readPolicy, reads: () => [reports.list], success: Schema.Number })` and `adminPage({ contract: contract("admin.reports", { queries: [Totals] }), id: "reports", ... })` in browser code, and the server registered `registerAdmin(Admin, { reports: ReportsPage.contract.application.toLayer({ "admin.reports.totals": () => totals }) })`. After, a server file declares `const Totals = query("totals", { readPolicy, reads: () => [reports.list], *run() { return yield* totals } })` and `export const Reports = defineModule({ name: "admin.reports", operations: [Totals], wire: adminReportsWire })`, `pnpm generate` writes the browser contract `Reports`, the browser page takes `adminPage({ contract: Reports, id: "reports", ... })` from the generated file, and the server registers `registerAdmin(Admin, { reports: Reports })` with the module. Each operation's handler moves from the `toLayer` record into its own `run`. A module must serve exactly its page's operations, so a retry-enabled jobs module cannot serve the read-only jobs page; TypeScript refuses the mismatch and the handler Layer defects on it with `Admin page <id> is served by a module whose operations differ from the page's`. The defects for a missing or extra page now read `Missing admin module: <id>` and `Unregistered admin module: <id>`.
- `adminRegistry(...pages)` returns only `pages`, because the served group now comes from the server modules. Browser code that read `Admin.group` merges the pages' contracts instead, `RpcGroup.make().merge(...Admin.pages.map((page) => page.contract))`, or passes each page's contract to `makeClient`, as in `makeClient({ statistics: StatisticsPage.contract })`. Only server code reads `registration.group` from `registerAdmin` or `mergeAdminRegistrations`; importing the registration into browser code pulls the server modules into the browser bundle.
- `adminPage` applies the page's permission to the browser contract and no longer adds a read policy to its queries, so `page.contract`'s queries keep the contract's own types. The page grant still guards every operation and the generated subscription through the permission middleware, and a module query's own read policy still restricts access further.

## 0.28.3 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.55.0 to 0.56.0.
- Update `@shivaedev/identity` from 0.38.1 to 0.38.2.
- Update `@shivaedev/react` from 0.55.0 to 0.55.1.

## 0.28.2 - 2026-11-21

### Changed

- the Users page's role change declares no invalidation of its own; the user directory's role assignment announces the changed user, which reruns the users list.

## 0.28.1 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.54.0 to 0.54.1.
- Update `@shivaedev/identity` from 0.37.0 to 0.38.0.
- Update `@shivaedev/react` from 0.54.0 to 0.54.1.

## 0.28.0 - 2026-11-21

### Breaking

- import from `@shivaedev/admin/matchAdminRoute.ts` instead of `@shivaedev/admin/adapters/matchAdminRoute.ts`, which moved out of `adapters/`.
- import from `@shivaedev/admin/validateAdminRoutes.ts` instead of `@shivaedev/admin/adapters/validateAdminRoutes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobButton.tsx` instead of `@shivaedev/admin/client/adapters/JobButton.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobDetail.tsx` instead of `@shivaedev/admin/client/adapters/JobDetail.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobList.tsx` instead of `@shivaedev/admin/client/adapters/JobList.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobPagination.tsx` instead of `@shivaedev/admin/client/adapters/JobPagination.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobTable.tsx` instead of `@shivaedev/admin/client/adapters/JobTable.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobsMetrics.tsx` instead of `@shivaedev/admin/client/adapters/JobsMetrics.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobsQueryPanel.tsx` instead of `@shivaedev/admin/client/adapters/JobsQueryPanel.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobsQueueView.tsx` instead of `@shivaedev/admin/client/adapters/JobsQueueView.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/JobsView.ts` instead of `@shivaedev/admin/client/adapters/JobsView.ts`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/RunScheduleControl.tsx` instead of `@shivaedev/admin/client/adapters/RunScheduleControl.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/SessionConfirmation.tsx` instead of `@shivaedev/admin/client/adapters/SessionConfirmation.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/SessionListView.tsx` instead of `@shivaedev/admin/client/adapters/SessionListView.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/SessionPagination.tsx` instead of `@shivaedev/admin/client/adapters/SessionPagination.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/SessionsView.ts` instead of `@shivaedev/admin/client/adapters/SessionsView.ts`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/Timestamp.tsx` instead of `@shivaedev/admin/client/adapters/Timestamp.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/UsersTable.tsx` instead of `@shivaedev/admin/client/adapters/UsersTable.tsx`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/UsersView.ts` instead of `@shivaedev/admin/client/adapters/UsersView.ts`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/adminPermissionGuard.ts` instead of `@shivaedev/admin/client/adapters/adminPermissionGuard.ts`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/jobsTypes.ts` instead of `@shivaedev/admin/client/adapters/jobsTypes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/admin/client/timestampText.ts` instead of `@shivaedev/admin/client/adapters/timestampText.ts`, which moved out of `adapters/`.

## 0.27.3 - 2026-11-20

### Changed

- unreadable job page options are refused with "This page of jobs could not be read. Open the jobs page again." instead of "Invalid job page options".

## 0.27.2 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.51.0 to 0.52.0.
- Update `@shivaedev/identity` from 0.34.2 to 0.35.0.
- Update `@shivaedev/react` from 0.51.0 to 0.52.0.

## 0.27.1 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.50.0 to 0.51.0.
- Update `@shivaedev/identity` from 0.34.1 to 0.34.2.
- Update `@shivaedev/react` from 0.50.0 to 0.51.0.

## 0.27.0 - 2026-11-20

### Breaking

- `SessionsView` takes the bound revoke command as `revoke` and no longer takes `runtime`. Before: `<SessionsView revoke={client.sessions.revoke.run} runtime={client.runtime} … />`. After: `<SessionsView revoke={client.sessions.revoke} … />`.

## 0.26.4 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

### Fixed

- an admin page rebuilt from a contract keeps the contract's subject and guards each operation with it once, and re-applies only the middleware applied to the whole contract instead of the first operation's.

## 0.26.3 - 2026-11-19

### Changed

- Update `@shivaedev/access` from 0.6.3 to 0.6.4.
- Update `@shivaedev/changes` from 0.13.0 to 0.14.0.
- Update `@shivaedev/contract` from 0.47.0 to 0.48.0.
- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/identity` from 0.32.3 to 0.33.0.
- Update `@shivaedev/jobs` from 0.42.4 to 0.42.5.
- Update `@shivaedev/react` from 0.49.0 to 0.49.1.

## 0.26.2 - 2026-11-18

### Changed

- Update `@shivaedev/contract` from 0.46.0 to 0.47.0.
- Update `@shivaedev/identity` from 0.32.2 to 0.32.3.
- Update `@shivaedev/react` from 0.48.1 to 0.49.0.

## 0.26.1 - 2026-11-18

### Changed

- Update `@shivaedev/changes` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.45.0 to 0.46.0.
- Update `@shivaedev/identity` from 0.32.1 to 0.32.2.
- Update `@shivaedev/jobs` from 0.42.3 to 0.42.4.
- Update `@shivaedev/react` from 0.48.0 to 0.48.1.

## 0.26.0 - 2026-11-18

### Added

- `UsersView`, `SessionsView` and `JobsView` take optional `locale` and `timeZone` props, a BCP 47 language tag and an IANA zone name, and show their times in them. Pass the values the application reads from identity's `AccountPreferences`; admin does not read them itself. A value the browser's `Intl` cannot read falls back to the browser's locale and time zone.

### Changed

- The Users, Sessions and Jobs views show each time as a date and a time with seconds and the zone's short name, such as `20 Oct 2026, 14:34:56 CEST`, in the browser's locale and time zone, instead of the raw ISO timestamp. The `<time>` element's `dateTime` attribute keeps the UTC instant in ISO form, and the job detail's Created, Started and Completed times are now `<time>` elements too. A test that reads the visible text of these times needs the new text, or the `dateTime` attribute for the instant.

## 0.25.0 - 2026-11-11

### Added

- `RegisteredQueues` from `@shivaedev/admin/server/RegisteredQueues.ts` holds the queues operators may administer; `pgBossQueues` builds it from the application's jobs service, keeping the payload Schemas' decoding services on its Layer.
- An admin page's operations can be a module built with `defineModule`: pass the generated client contract to `adminPage` and register `moduleHandlers(Module)` for the page, beside pages with hand-written handlers in the same registry.
- The package's build writes `src/generated` and `dist/generated` before compiling, so the published archive holds the generated client contracts.

### Changed

- The sessions page uses identity's generated sessions contract, so a browser bundle with the page holds none of identity's server code.

### Fixed

- `adminPage` keeps each query's own payload and success types for a generated contract with several queries, so its bound client's queries no longer return the union of every query's success.

### Breaking

- The Jobs pages are fixed pages instead of factories over the queue list. Replace `jobsPage(...queues)` from `@shivaedev/admin/jobs/page.ts` with `JobsPage` from `@shivaedev/admin/jobs/Page.ts`, and `jobsPageWithRetry(...queues)` from `@shivaedev/admin/jobs/retryPage.ts` with `JobsPageWithRetry` from `@shivaedev/admin/jobs/PageWithRetry.ts`. The pages no longer carry `queues` or `schedules`: pass the application's queue and schedule declarations to `JobsView` directly.
- Their operations are the modules `Jobs` from `@shivaedev/admin/Jobs.ts` and `JobsWithRetry` from `@shivaedev/admin/JobsWithRetry.ts`, which are server code. Replace `jobsHandlers(page, JobsService)` (`@shivaedev/admin/server/jobsHandlers.ts`) with `moduleHandlers(Jobs)` and `jobsHandlersWithRetry(page, JobsService)` (`@shivaedev/admin/server/jobsHandlersWithRetry.ts`) with `moduleHandlers(JobsWithRetry)`, with `moduleHandlers` from `@shivaedev/contract/moduleHandlers.ts`, and provide `pgBossQueues(JobsService, ...queues)` from `@shivaedev/admin/server/adapters/pgBossQueues.ts` to the handlers. `jobsReadHandlers` and `jobsFailures` are removed. Browser code that needs the client contracts imports `Jobs` from `@shivaedev/admin/generated/Jobs.ts` and `JobsWithRetry` from `@shivaedev/admin/generated/JobsWithRetry.ts`.
- Listed jobs and job details are `JobsRow` from `@shivaedev/admin/jobs/Row.ts` and dead-letter copies are `JobsDeadLetter` from `@shivaedev/admin/jobs/DeadLetter.ts`; `jobSchema`, `deadLetteredSchema`, `jobPage` and `JobsFailures` from `@shivaedev/admin/jobs/schemas.ts` are removed. A job's `queue` and a copy's `sourceQueue` are strings. `JobsNotFailed` moved from `@shivaedev/admin/jobs/retryPage.ts` to `@shivaedev/admin/jobs/NotFailed.ts`.
- Each Jobs operation declares only the rejections it can raise, and `next`, job lookups and `runScheduleNow` travel as encoded `Option` values instead of nullable ones; deploy the browser and the server together.
- The Users page is a fixed page instead of a factory: replace `usersPage(AppAccess)` from `@shivaedev/admin/users/page.ts` with `UsersPage` from `@shivaedev/admin/users/Page.ts`. Its operations are the module `Users` from `@shivaedev/admin/Users.ts`, which is server code; register them with `users: moduleHandlers(Users)`, with `moduleHandlers` from `@shivaedev/contract/moduleHandlers.ts`. `usersHandlers` (`@shivaedev/admin/server/usersHandlers.ts`) is removed. Browser code that needs the client contract imports `Users` from `@shivaedev/admin/generated/Users.ts`.
- `admin.users.changeRole` takes the role as a string. The application's role set still decides which roles exist: `betterAuthUserDirectory(AppAccess, ...)` refuses an undeclared role with `AuthUnavailable` before writing anything.
- The `UsersList` schema from `@shivaedev/admin/users/page.ts` is now the `UsersList` type from `@shivaedev/admin/users/List.ts`: replace `typeof UsersList.Type` with `UsersList`.
- `admin.users.list` takes its success from what the operation returns, so `next` travels as an encoded `Option` instead of a nullable cursor; deploy the browser and the server together.

## 0.24.3 - 2026-11-11

### Changed

- Update `@shivaedev/access` from 0.6.2 to 0.6.3.
- Update `@shivaedev/changes` from 0.11.1 to 0.12.0.
- Update `@shivaedev/contract` from 0.43.5 to 0.44.0.
- Update `@shivaedev/errors` from 0.11.0 to 0.12.0.
- Update `@shivaedev/identity` from 0.31.1 to 0.31.2.
- Update `@shivaedev/jobs` from 0.42.1 to 0.42.2.
- Update `@shivaedev/react` from 0.47.1 to 0.47.2.

## 0.24.2 - 2026-11-10

### Changed

- Update `@shivaedev/contract` from 0.43.4 to 0.43.5.
- Update `@shivaedev/identity` from 0.31.0 to 0.31.1.
- Update `@shivaedev/react` from 0.47.0 to 0.47.1.

## 0.24.1 - 2026-11-08

### Changed

- Update `@shivaedev/access` from 0.6.1 to 0.6.2.
- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.
- Update `@shivaedev/identity` from 0.30.6 to 0.31.0.
- Update `@shivaedev/jobs` from 0.42.0 to 0.42.1.
- Update `@shivaedev/react` from 0.46.7 to 0.47.0.

## 0.24.0 - 2026-11-08

### Breaking

- `jobsReadHandlers` now takes only the page and reads the `PgBossInspection` service from its Effect environment. Direct callers migrate from `jobsReadHandlers(JobsPage, JobsService)` to `jobsReadHandlers(JobsPage)` and provide `PgBossInspection`; `jobsHandlers` and `jobsHandlersWithRetry` keep their existing service-tag parameters and provide inspection internally.
- duplicate page ids, RPC tags and routes now fail with the same messages when the handler Layer is built, rather than while `adminRegistry` is called. `validateAdminRoutes` now returns an Effect; direct callers should yield it instead of calling synchronously.

## 0.23.7 - 2026-11-08

### Changed

- Update `@shivaedev/react` from 0.46.5 to 0.46.6.

## 0.23.6 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.2 to 0.43.3.
- Update `@shivaedev/identity` from 0.30.4 to 0.30.5.
- Update `@shivaedev/react` from 0.46.4 to 0.46.5.

## 0.23.5 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.3 to 0.30.4.
- Update `@shivaedev/jobs` from 0.41.3 to 0.41.4.
- Update `@shivaedev/react` from 0.46.3 to 0.46.4.

## 0.23.4 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.1 to 0.43.2.
- Update `@shivaedev/identity` from 0.30.2 to 0.30.3.
- Update `@shivaedev/jobs` from 0.41.2 to 0.41.3.
- Update `@shivaedev/react` from 0.46.2 to 0.46.3.

## 0.23.3 - 2026-11-07

### Changed

- Update `@shivaedev/access` from 0.6.0 to 0.6.1.
- Update `@shivaedev/changes` from 0.11.0 to 0.11.1.
- Update `@shivaedev/contract` from 0.43.0 to 0.43.1.
- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/identity` from 0.30.1 to 0.30.2.
- Update `@shivaedev/jobs` from 0.41.1 to 0.41.2.
- Update `@shivaedev/react` from 0.46.1 to 0.46.2.

## 0.23.2 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.0 to 0.30.1.
- Update `@shivaedev/jobs` from 0.41.0 to 0.41.1.
- Update `@shivaedev/react` from 0.46.0 to 0.46.1.

## 0.23.1 - 2026-11-06

### Changed

- Update `@shivaedev/contract` from 0.42.0 to 0.43.0.
- Update `@shivaedev/identity` from 0.29.2 to 0.30.0.
- Update `@shivaedev/react` from 0.45.1 to 0.46.0.

## 0.23.0 - 2026-11-06

### Added

- Run schedules from the admin Jobs view on retry-enabled pages, guarded by the existing jobs management permission.

## 0.22.1 - 2026-11-06

### Changed

- Update `@shivaedev/contract` from 0.41.0 to 0.42.0.
- Update `@shivaedev/identity` from 0.29.0 to 0.29.1.
- Update `@shivaedev/react` from 0.44.2 to 0.45.0.

## 0.22.0 - 2026-11-06

### Breaking

- Generated page subscriptions return their initial authorized query value. Raw subscription consumers handle `Result` instead of waiting for an initial `Resync`.

## 0.21.1 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.39.0 to 0.40.0.
- Update `@shivaedev/identity` from 0.27.0 to 0.28.0.
- Update `@shivaedev/jobs` from 0.39.0 to 0.40.0.
- Update `@shivaedev/react` from 0.44.0 to 0.44.1.

## 0.21.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.20.5 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.37.0 to 0.38.0.
- Update `@shivaedev/identity` from 0.26.2 to 0.26.3.
- Update `@shivaedev/jobs` from 0.37.1 to 0.38.0.
- Update `@shivaedev/react` from 0.42.0 to 0.43.0.

## 0.20.4 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.36.1 to 0.37.0.
- Update `@shivaedev/identity` from 0.26.1 to 0.26.2.
- Update `@shivaedev/jobs` from 0.37.0 to 0.37.1.
- Update `@shivaedev/react` from 0.41.2 to 0.42.0.

## 0.20.3 - 2026-11-04

### Changed

- Update `@shivaedev/identity` from 0.26.0 to 0.26.1.
- Update `@shivaedev/jobs` from 0.36.0 to 0.37.0.
- Update `@shivaedev/react` from 0.41.1 to 0.41.2.

## 0.20.2 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.20.1 - 2026-11-04

### Changed

- Update `@shivaedev/identity` from 0.24.0 to 0.25.0.
- Update `@shivaedev/jobs` from 0.35.0 to 0.35.1.
- Update `@shivaedev/react` from 0.40.0 to 0.41.0.

## 0.20.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.19.5 - 2026-11-04

### Changed

- Update `@shivaedev/contract` from 0.34.0 to 0.35.0.
- Update `@shivaedev/identity` from 0.23.0 to 0.23.1.
- Update `@shivaedev/react` from 0.38.1 to 0.39.0.

## 0.19.4 - 2026-11-04

### Changed

- Update `@shivaedev/access` from 0.4.1 to 0.4.2.
- Update `@shivaedev/contract` from 0.33.1 to 0.34.0.
- Update `@shivaedev/errors` from 0.7.0 to 0.8.0.
- Update `@shivaedev/identity` from 0.22.1 to 0.23.0.
- Update `@shivaedev/jobs` from 0.33.0 to 0.34.0.
- Update `@shivaedev/react` from 0.38.0 to 0.38.1.

## 0.19.3 - 2026-11-03

### Changed

- Update `@shivaedev/contract` from 0.33.0 to 0.33.1.
- Update `@shivaedev/identity` from 0.22.0 to 0.22.1.
- Update `@shivaedev/jobs` from 0.32.0 to 0.33.0.
- Update `@shivaedev/react` from 0.37.0 to 0.38.0.

## 0.19.2 - 2026-11-03

### Changed

- Update `@shivaedev/identity` from 0.21.0 to 0.22.0.
- Update `@shivaedev/react` from 0.36.0 to 0.37.0.

## 0.19.1 - 2026-11-03

### Changed

- Jobs pages read queue state through the shared jobs inspection service.

## 0.19.0 - 2026-11-03

### Added

- The Jobs view accepts queue declarations to show labels and payload subject columns. Subject values use the existing masked inspection payload, including on dead-letter copies grouped under their source queue. String-only queue lists remain supported.

### Fixed

- Read job failures through jobs' sanitized readout so details and listings expose the same failure messages.

### Breaking

- Move admin's default React views and their supporting modules from `@shivaedev/admin/client/` to `@shivaedev/admin/client/adapters/`. Change the import prefix for `UsersView.ts`, `UsersTable.ts`, `SessionsView.ts`, `SessionConfirmation.ts`, `SessionListView.ts`, `SessionPagination.ts`, `JobsView.ts`, `JobsMetrics.ts`, `JobsQueryPanel.ts`, `JobsQueueView.ts`, `JobButton.ts`, `JobDetail.ts`, `JobList.ts`, `JobPagination.ts`, `JobTable.ts` and `jobsTypes.ts`; exported names stay the same. The old paths have no aliases. Point Tailwind sources at `@shivaedev/admin/src/client/adapters`.
- Make `react`, `@effect/atom-react` and `@shivaedev/react` optional peers of admin. Applications using the default views must install all three explicitly; registry, contract and guard consumers need only the required `effect` peer.
- Admin no longer exports `AppUser`, `UserListInput` or `UserList` from `@shivaedev/admin/users/roles.ts`. Import `DirectoryUser` (in place of `AppUser`), `UserListInput` and `UserList` directly from `@shivaedev/identity/users.ts`. The page-specific `UsersList` response remains in `@shivaedev/admin/users/page.ts`.
- Import `ChangeRoleInput` from `@shivaedev/admin/users/ChangeRoleInput.ts` instead of the removed `@shivaedev/admin/users/roles.ts` module.
- Admin's `usersHandlers` now takes only the users page. Replace `usersHandlers(page, access, authOptions)` with `usersHandlers(page)` and provide identity's `UserDirectory` service, such as `betterAuthUserDirectory(access, authOptions)` from `@shivaedev/identity/server/better-auth/adapters/userDirectory.ts`, to the handlers.
- Admin's `listUsers` and `changeUserRole` in `@shivaedev/admin/server/users.ts` now take only their input. Replace `listUsers(access, input, authOptions)` and `changeUserRole(access, input, authOptions)` with `listUsers(input)` and `changeUserRole(input)`, and provide the same `UserDirectory` layer. Permissions remain enforced through `SessionUser`.
- Users queries now read identity's user keys. Migrate custom Users subscriptions from the `admin.users` change collection to `userKeys.list` from `@shivaedev/identity/users.ts`.
- The built-in Jobs page compiles against jobs-owned `JobState` and `ListedJob` contracts. Replace explicit pg-boss metadata annotations with types from `@shivaedev/jobs/server/job.ts` and `@shivaedev/jobs/server/health.ts` when adapting job reads to admin operations.

## 0.18.1 - 2026-11-02

### Changed

- Update `@shivaedev/changes` from 0.7.0 to 0.8.0.
- Update `@shivaedev/contract` from 0.30.2 to 0.31.0.
- Update `@shivaedev/identity` from 0.18.0 to 0.19.0.
- Update `@shivaedev/jobs` from 0.29.2 to 0.30.0.
- Update `@shivaedev/react` from 0.33.0 to 0.34.0.

## 0.18.0 - 2026-11-02

### Added

- Accept the application's Better Auth options in role assignment, provider-account role seeds and admin Users handlers to follow custom table and column mappings. Existing calls retain the default mapping.

### Fixed

- Preserve permission read policies on admin page queries so live collection reads load and refresh after writes across tenants, while retaining the page grant and query restrictions.
- Apply the first registered page's permission to `/admin` and `/admin/` in both the client and server guards.
- Match detail routes with a declared trailing slash consistently with page routes.
- Accept session-scoped contracts in `adminPage` and preserve their scope through middleware and client binding, including queries using `readsCollections`.
- Redact scheduled worker logs using the same diagnostic policy as queue workers. Job details sanitize stored failure output and source failure output through the same schema as job listings, including native pg-boss timeout records.
- Preserve the configured role column when mounting stored roles, generating role-aware migrations and checking the auth schema.

### Breaking

- Reject overlapping admin route patterns and detail paths outside their page at registry composition. Move colliding pages to distinct routes and place each detail under its page path.

## 0.17.0 - 2026-11-01

### Changed

- Identity operation spans use the `Identity` prefix, including `Identity.resolveSession` and `Identity.betterAuthSession`. Adjust trace queries that used `Platform` or `PlatformRpc` names.

### Breaking

- Identity reads `SessionPolicy` from the Effect environment. Import the service from `@shivaedev/identity/server/SessionPolicy.ts` and construct one `Layer.succeed(SessionPolicy, { origin, provider, roles, streamRevalidationInterval })`, omitting optional fields as needed. Replace `SessionPolicy<TSession>` annotations with `SessionPolicy["Service"]`; provider-specific types remain on `SessionProvider<TSession>`. Remove policy arguments from session middleware constructors, `resolveSession`, `withSessionUser`, `permissionLayer`, `permissionRoute`, session lookup, rechecks and stream revalidation; provide the policy Layer to the composed readers. Profiles and provider accounts are decoded at their middleware boundaries from the shared provider.
- Server's `appHost` `sessions` option accepts that Layer and supplies it to middleware, application routes, sockets and change subscriptions. Wrap the previous policy object in `Layer.succeed(SessionPolicy, policy)`. Remove the session-shape generic from host option and factory types, and remove the policy argument from `hostChanges` and `bearerSocketRpc`.
- Admin uses identity's `SessionPolicy` directly. Replace `AdminSessions` imports and Layers with the identity service, and provide the policy once through the host instead of separately to admin handlers and documents.
- MCP's `mcpRoutes` reads `SessionPolicy` from the environment. Remove its `sessions` option and the session-shape generic from `McpOptions`; `betterAuthMcp` now returns `sessions` as a policy Layer, which can be passed to the host or supplied to MCP routes with `HttpRouter.provideRequest(oauth.sessions)` when the host also serves cookie-authenticated RPC.

## 0.16.3 - 2026-11-01

### Changed

- Update `@shivaedev/access` from 0.3.4 to 0.3.5.
- Update `@shivaedev/contract` from 0.30.0 to 0.30.1.
- Update `@shivaedev/errors` from 0.4.0 to 0.4.1.
- Update `@shivaedev/identity` from 0.15.0 to 0.16.0.
- Update `@shivaedev/jobs` from 0.28.3 to 0.29.0.
- Update `@shivaedev/react` from 0.31.0 to 0.31.1.

## 0.16.2 - 2026-11-01

### Changed

- Update `@shivaedev/identity` from 0.14.0 to 0.15.0.
- Update `@shivaedev/jobs` from 0.28.2 to 0.28.3.
- Update `@shivaedev/react` from 0.30.1 to 0.31.0.

## 0.16.1 - 2026-10-31

### Changed

- Update `@shivaedev/identity` from 0.13.0 to 0.14.0.
- Update `@shivaedev/jobs` from 0.28.1 to 0.28.2.

## 0.16.0 - 2026-10-31

### Added

- Admin pages can declare a detail path under `route.detail`. `adminDocuments` and `adminPermissionGuard` use the registered page's permission for its list and detail paths.
- Identity permission layers accept native context keys for permission middleware.

### Fixed

- Generated apps use admin registration for permission layers and guard each admin document by its registered page.

### Breaking

- Admin registrations install their pages' permission middleware and require `AdminSessions` when their handler layer builds. Provide `Layer.succeed(AdminSessions, sessions)` once at the host instead of installing each page's `permissionLayer` by hand. Missing policy fails startup with the page id and permission name.
- Declare page middleware with identity’s `permissionMiddleware` so it provides `Identity` and `SessionUser` with the shared identity failures.
- Generated apps import `ReadStatistics` from `#ReadStatistics.ts` and `StatisticsPermission` from `#modules/notes/StatisticsPermission.ts`; migrate custom imports of `#appPermissions.ts` when applying the template update.

## 0.15.0 - 2026-10-31

### Added

- `migrateBetterAuth` runs Better Auth schema migrations using the database from Effect's SQL service. Applications pass auth configuration without a database pool.

### Fixed

- Generated applications start with no quality baseline and rely on the jobs package’s peer installation of `pg-boss`.
- Loaded editors construct their form from the supplied row without an unreachable synchronous guard.

### Breaking

- `registerAdmin` reports missing or extra page handlers as defects when its handler Layer is built. Consumers that catch synchronous registration errors must instead observe Layer acquisition failures.

## 0.14.0 - 2026-10-31

### Added

- Jobs Layers accept `retired` queue names, deleting their queues and schedules before registering current workers once the database release is active. Dead-letter queues remain unless explicitly retired. Custom clients can expose native `deleteQueue` and `unschedule` capabilities.
- Jobs health accepts explicit queue names. Jobs admin pages use their declared names for health and accept a browser-safe `{ name }` entry for schedules registered only by a worker, with null payloads for their runs.

## 0.13.0 - 2026-10-31

### Added

- `JobsView` from `@shivaedev/admin/client/JobsView.ts` renders failed and dead-lettered jobs, readable failure summaries, health, counts, pagination and detail using the application's bound Jobs client and shared queue names. An optional native retry action enables retry for failed originals; the Jobs page's grants remain enforced by its host.
- Provide `SessionsPage` and `SessionsView` using identity's session administration calls and permission, with session timestamps, an own-session marker and inline revoke confirmation. Applications supply the current session id and sign-out callback.
- Generated starters mount the Sessions admin page and sign out after revoking the current session.
- Jobs dead-letter entries and admin Jobs RPC responses carry `sourceQueue`, the name of the original queue.
- Jobs encode and decode durable payloads through Effect's JSON codec, so native `Schema.Redacted` fields reach workers with their real values.
- Contract exports the `signedIn` read policy and `validateReadPolicies(group)` for native hosts to validate their RPC group during Layer construction.

### Changed

- Generated starters use the shared admin Jobs view and include its styles from both standalone and workspace installs.

### Fixed

- Successful jobs clear their dead-letter copies in the completion transaction. Copies of unretried jobs and failed retries remain listed. Schema installation also clears copies whose retained source already completed.
- Job inspection and worker logs mask native `Redacted` values and fields recognized by the errors package's sensitive-key policy. The admin Jobs page carries masked inspection data over RPC without re-encoding it through the payload schema.
- Admin's built-in Users and Jobs queries and Work Board's daemon diagnostics queries explicitly declare read policies; existing permission and loopback boundaries continue to own access.

### Breaking

- Consumers constructing `DeadLetteredJob` values or admin dead-letter responses must supply `sourceQueue`. Applications using `migrate: false` must run `installPgBossSchema` during upgrade to install the completion trigger.
- Jobs `getJob`, `failedJobs` and `deadLetteredJobs`, and admin Jobs RPC results, now return masked `data: unknown` instead of a typed worker payload. Consumers must treat this as diagnostic data and narrow it before reading fields; obtain operational payloads in queue handlers. Admin RPC no longer applies the queue's payload encoding or requires its encoding services for results.
- Every contract query requires a `readPolicy`, including plain RPC reads. Add `readPolicy: signedIn` for any signed-in viewer, an explicit `() => Effect.succeed(true)` for public reads, or an application policy for restricted reads. Plain calls without a policy now fail closed with `MissingReadPolicy` even on native servers that bypass startup validation.
- The application server Layer fails with typed `MissingReadPolicies` before listening when untyped queries omit policies. Handle this boot error if your application narrows startup failures; its `queries` field lists every affected RPC. Query atom error types now follow their native RPC errors without an extra client-side `MissingReadPolicy` branch. Custom `ChangesQueries` annotations must now include their query definitions in `queries` alongside `resolve`.

## 0.12.3 - 2026-10-31

### Changed

- Update `@shivaedev/contract` from 0.26.0 to 0.27.0.
- Update `@shivaedev/identity` from 0.10.0 to 0.10.1.
- Update `@shivaedev/jobs` from 0.24.0 to 0.25.0.
- Update `@shivaedev/react` from 0.26.0 to 0.27.0.

## 0.12.2 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.
- Server RPC failures, request diagnostics and traces use the sensitive keys from their own RPC schemas, so registering another RPC cannot redact their public failure tags or messages.
- Admin Jobs schemas mark job payload and failure-detail containers sensitive without marking generic `_tag` or `message` fields sensitive.

## 0.12.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.12.0 - 2026-10-30

### Added

- Access exports `AssignRoles` and `LastRoleAssigner` from `@shivaedev/access/roles.ts` for shared role policy declarations.
- Identity provides `assignRole(access, userId, role)` for trusted seeds and operator commands. Supply `SqlClient` and `Reactivity`; it returns whether storage changed and uses the Users page's PostgreSQL lock, last-role-assigner guard and commit invalidation.

### Breaking

- Identity mounts with `roles` close Better Auth's `/admin/set-role`, `/admin/update-user` and `/admin/create-user` HTTP endpoints and set its admin plugin's `adminRoles` to `[]`. Remove that setup from applications. Use the admin Users page for authorized requests and identity's `assignRole` for trusted server commands.
- Admin consumers import `AssignRoles` and `LastRoleAssigner` from `@shivaedev/access/roles.ts` instead of `@shivaedev/admin/permissions.ts` and `@shivaedev/admin/users/roles.ts`. The Users page uses identity's shared assignment operation; its permission checks, typed refusal and audit log remain.

## 0.11.2 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.11.1 - 2026-10-30

### Fixed

- Stack UsersView users as labelled cards below 640px so role controls fit on phone screens, while retaining the desktop table.

## 0.11.0 - 2026-10-30

### Fixed

- Live reads and change subscriptions preserve policy failures instead of reporting read denial. Generated starter apps report notes database connection failures as `ServiceUnavailable` during the owner's live read.

### Breaking

- Query read policies declare their error and service channels with `QueryReadPolicy<Payload, E, R>`. Declare policy errors in the query's `rejections` and provide policy services when building its handler Layer. Custom subscription adapters call `querySubscription(rpc, references, viewer)` instead of resolving requests themselves. Use the native RPC type when calling `authorizeReads` or `resolveChanges` so their inferred channels include policy requirements and errors. The generated change stream includes the queries' declared rejections and service requirements; consumers handling that stream must handle those errors too.
- Admin pages install their permission's read policy for every query, preserving additional query restrictions. Remove repeated page-grant policies from individual queries and supply the page's permission middleware with the handler Layers.

## 0.10.2 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.10.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.10.0 - 2026-10-30

### Added

- Access exports the `Permission` Schema and derives its type from it. Role resolution and identity session decoding use that Schema.
- Access exports `forbidden(permission)` and `unauthorized()` from `refusal.ts` for consistent permission refusals.
- Jobs services share one scoped pg-boss client through the Effect environment. Registration, worker and producer Layers use the same connection and pool settings.
- Service definitions accept marked generic methods alongside declared dependencies. Generic signatures retain their caller requirements unchanged; initialization can capture declared dependencies as private state.

### Changed

- User reads validate rows with `SqlSchema` using the shared `AppUser` fields. User operation spans are named `Admin.listUsers` and `Admin.changeUserRole`; adjust trace filters that used the `Platform` names.

### Fixed

- Retry wake-up reads run within the worker scope and log redacted failures without failing other jobs in the batch or spending their retries.
- Default pg-boss client error logs redact secrets in messages through `@shivaedev/errors`.

### Breaking

- Retrying failed jobs now requires `RetryJobs` (`jobs.retry`) in addition to `ReadJobs` (`jobs.read`). Add `RetryJobs` from `@shivaedev/admin/permissions.ts` to application roles that should keep retrying jobs; roles with only `ReadJobs` can still inspect jobs but receive `Forbidden` when retrying.
- `AppUser` now decodes PostgreSQL `Date` timestamps into UTC `DateTime` values. Direct Schema callers must pass a `Date` for `createdAt`; use `Schema.toCodecJson(AppUser)` when decoding or encoding JSON timestamps. Native RPC keeps ISO strings on the wire and UTC `DateTime` values for callers.
- Jobs handler failures persist only `JobFailure` (`_tag` and a redacted `message`); failed and dead-letter listings and admin job responses expose that shape or `null`. Consumers can import the shared `JobFailure` Schema from `@shivaedev/jobs/JobFailure.ts` and must read these fields instead of arbitrary error properties, stacks or causes. Older and native pg-boss failures without a tag decode with `_tag: "Error"`, and their messages are redacted when read; outputs without a string message fail decoding.
- Jobs listings reject invalid page limits and cursors with `SchemaError`; consumers must handle it alongside `PgBossError` and `PgBossPayloadError`. Admin listings report these inputs as `BadRequest`; clients must handle that rejection instead of `JobsUnavailable`.
- Access, identity and React now share access's grant evaluator: an `any` grant covers an `own` check for the same permission name. An `own` grant still cannot cover an `any` check. Applications that need separate capabilities must declare separate permission names; record ownership checks still belong in `canAccess` or `requireAccess`.
- Replace `Access.requirePermission(user, permission)` with `requirePermission(yield* Access.resolve(user.role), permission)` from `@shivaedev/access/requirePermission.ts`. The new function takes a signed-in user; reject an absent session with `unauthorized()` from `@shivaedev/access/refusal.ts` before resolving its role. `requireAccess` continues to handle signed-out users itself.
- Replace identity's `requirePermission(permission)` with access's `requirePermission(yield* SessionUser, permission)`. There is no identity re-export. Admin's built-in handlers use this shared enforcement.
- Access's `requireAccess` now uses the shared permission refusal message, `Permission required: <name> (<strength>)`, instead of `Access denied: <name>`. Consumers should branch on the `Forbidden` tag.
- Move connection, pool, client factory, cache key and stop options from each `Jobs.layer` call into one `pgBossLayer` from `@shivaedev/jobs/server/service.ts`. Supply `connectionString` as `Redacted<string>` and provide that Layer to the merged jobs services. Keep only `jobs` and `onError` in `Jobs.layer`.
- Call `jobs.health()` instead of yielding `jobs.health`. Custom jobs service implementations must expose health as a method. Admin's built-in jobs handlers call the method automatically. Jobs services passed to webhook routes and enqueue helpers must also implement the new method shape.
- Identity treats an undeclared stored user role as a defect naming the role, rather than `AuthUnavailable`. RPC request tracing logs the defect and Better Auth's session endpoint returns HTTP 500. Consumers must correct the user's stored role or restore its application declaration; reserve `AuthUnavailable` handling for provider outages.
- Admin role assignment trusts its typed role input and leaves session role resolution to identity. RPC consumers need no change: the contract decodes the role. Direct callers of `changeUserRole` must decode untrusted role input with the application's `Role` schema before calling it.

## 0.9.0 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

### Breaking

- `@shivaedev/admin`: Move page declarations and `registerAdmin` handler maps into their owning modules. Combine their registries with `mergeAdminRegistries` in browser composition and their registrations with `mergeAdminRegistrations` in the application host. Registration now exposes its pages; duplicate page ids are rejected by TypeScript as well as at runtime. Keep each module's handler Layer with its page registration.
- `@shivaedev/create-app`: The starter foundation owns Users and Jobs, and notes registers only its statistics page. Move application pages and handlers into their owning module registrations and combine them at the host; client modules contribute navigation through their own registry. Run `create-app update` to merge the starter side, preserving application customizations through its normal merge flow. Minimal apps retain Users and Jobs when notes is removed.

## 0.8.2 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.8.1 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.8.0 - 2026-10-28

### Added

- Register schedule definitions beside queues on the admin Jobs page, with null payloads in failed runs, dead-letter listings and job lookups. Pages with no queues can register handlers and serve health.
- Read stored jobs with null payload schemas through the jobs service without changing queue payload validation.
- Show an empty state in the starter Jobs view when no queues or schedules are registered.

### Fixed

- Enforce declared query read policies at the hosted RPC handler boundary, including contracts without identity middleware, whose viewer is anonymous. Query RPC error schemas include `QueryReadDenied` so native clients receive typed refusals before handlers run.
- Keep collection methods and untyped schema internals from making data parameters appear to carry callable services. Direct service implementations, nested dependency fields and service arrays remain subject to `effect/service-parameters`.

### Breaking

- Move key imports from `@shivaedev/contract/keys.ts` to `@shivaedev/changes/keys.ts`. Declare bucket fields with `collection(name, idSchema, fields)` and publish affected buckets alongside record keys.
- Replace collection policy maps, `mergeReadPolicies`, `ReadPolicy` and `ReadPolicyMemoWindow` with each query's `readPolicy(payload, viewer)`. Declare the same query's live scope with `reads(payload, viewer)`. Bound query atoms and subscriptions refuse missing policies with a declaration error; one-off query `run` calls remain available. Denied queries refuse the entire subscription. Server adapters replace `QueryReads` and `ChangesReads` with `QueryDefinition` and `ChangesQueries`. Custom middleware calls `authorizeReads(effect, request, viewer)` and declares `MissingReadPolicy` and `QueryReadDenied` errors.
- Custom subscription adapters yield `ChangesQueries.resolve(references)`, call `querySubscription(requests, viewer)` and pass the authorized result to `makeLiveServer.subscribe(subscription, context)`. Metadata values expose `QueryDefinition.definition` and `CommandInvalidation.invalidates` instead of bare definitions and callbacks. Yield the Effect returned by `queryKeys(queries, references)` when projecting keys for a custom stream. `resolveChanges` supplies the authorized subscription in hosted applications. Changed hints can carry query positions so bindings can rerun session-scoped reads without deriving session scopes in the browser.
- Remove `appHost`'s `readPolicy` option and module policy registration. Session and permission middleware apply query policies using the current session viewer. Handle the new typed policy errors in native clients, including `QueryReadDenied` on query RPCs without identity middleware; widen explicit query error annotations accordingly.
- Replace `sessionCommandChanges` with `commandChanges` for custom session middleware. Command invalidation callbacks can receive the session viewer as their third argument. Announce viewer buckets there; background writers must explicitly publish those bucket keys after commit.
- Built-in admin queries declare their permission policies alongside their schemas and read scopes. Consumers keep supplying the existing session and permission middleware layers.
- Local Work Board and Fleet queries declare their existing loopback read access explicitly so their generated live subscriptions remain available.

## 0.7.0 - 2026-10-27

### Added

- Admin pages declare domain permissions shared by RPC middleware and client route metadata. Generated apps declare one role per file, with explicit grants and one permission fallback page.
- Users with `roles.assign` assign a user's single role from the application's declared role set. Role changes cannot remove the final holder of that permission.

### Breaking

- Replace `OpenAdmin` and `AdminPermission` with each page's domain permission: `ReadUsers`/`UsersPermission` or `ReadJobs`/`JobsPermission`. Custom `adminPage` declarations must pass their own `permissionMiddleware` as `permission`; provide its `permissionLayer` at the server host and use `page.route.permission` with React's `permissionGuard` and `PermissionBoundary`.
- Replace the `UsersPage` singleton with `usersPage(AppAccess)` and register `usersHandlers(UsersPage, AppAccess)`. Pass `roles={AppAccess.Role.literals}` to `UsersView`. Server callers pass `AppAccess` first to `listUsers` and `changeUserRole`.
- Replace `ChangeUserRoles` with `AssignRoles` (`roles.assign`), and handle `LastRoleAssigner` instead of `LastOwner`. User results contain `role` instead of `roles`; `changeRole` takes `{ userId, role }` without `grant`. The fixed `UserRole` Schema is removed; use `AppAccess.Role`.
- Existing generated apps must migrate stored comma-separated roles to one declared role string before running the new app. Preserve every final role assigner's access during that data migration. Run the create-app updater to merge the starter's new role files, imports, server permission Layers and client permission boundary; resolve customized wiring conflicts and install dependencies. The updater does not migrate database values. Bootstrap now creates one `owner` role, whose explicit grants include access to all admin pages.

## 0.6.0 - 2026-10-27

### Added

- Own the app-user modules that lived in Platform: `users/roles.ts` holds the `user`, `admin` and `owner` roles, the browser-safe user schemas, `ChangeUserRoles` and `LastOwner`, and `server/users.ts` holds `listUsers` and `changeUserRole`.

### Changed

- Depend on `@shivaedev/identity`, `@shivaedev/errors`, `@shivaedev/access`, `@shivaedev/contract` and `@shivaedev/sql` instead of `@shivaedev/platform`.

## 0.5.0 - 2026-10-26

### Added

- Access role sets resolve stored role strings into their decoded role and declared permissions.
- Platform resolves application roles per request, exposes grants to handlers and the client session, and enforces declared permissions on RPCs and HTTP routes.

### Breaking

- Platform removes `requireAdmin`, `hasRole`, `AuthenticatedAdmin`, `AuthenticatedOwner`, their Layers, and `adminRoute`. Declare roles and permissions with `@shivaedev/access`, pass the role set once in `betterAuthMount(options, { roles })` and reuse its returned `sessions`, or configure `sessions.roles` for another provider. Replace role middleware with a class extending `permissionMiddleware<Self>()(id, permission)`, provide `permissionLayer(Middleware, sessions)`, and use `permissionRoute(sessions, permission)` for HTTP routes. Read `SessionUser.permissions` or the client session's `user.permissions` with `hasPermission`; use the application's access policy for record ownership. Unknown stored roles fail visibly and must be migrated to declared strings.
- Admin pages require `AdminPermission` from `@shivaedev/admin/permissions.ts`. Grant its `OpenAdmin` permission to the application's operator roles and provide `permissionLayer(AdminPermission, sessions)`. User role writes and controls require Platform's `ChangeUserRoles` permission. The existing admin role-list editor and last-owner invariant retain their storage format; declare its stored combinations in the application role set until migrating that editor.

## 0.4.0 - 2026-10-26

### Added

- Add the admin Users page, native RPC handlers and React view for paginated app users and owner-managed roles. Register `UsersPage` with `usersHandlers` beside Jobs and mount `UsersView` using its bound query and role action.
- Add Platform auth user listing and transactional role changes on the existing Better Auth PostgreSQL schema, with typed owner-only and last-owner failures, change invalidation and actor/timestamp logs.
- Mount Users in the starter and generated apps. Existing apps receive the wiring with `pnpm dlx @shivaedev/create-app@latest update` after these packages are released; review template conflicts and install dependencies. Newly bootstrapped administrators also hold the owner role.
- Provide the shared expected failure schemas and `rejectedField` in `@shivaedev/effect-contract/errors/`, so browser-safe contract consumers can use them without depending on Platform. Tags, schema fields and RPC encoding remain the same.

### Breaking

- Move all imports from `@shivaedev/platform/errors/taxonomy.ts` to `@shivaedev/effect-contract/errors/taxonomy.ts`, and from `@shivaedev/platform/errors/rejectedField.ts` to `@shivaedev/effect-contract/errors/rejectedField.ts`. The old modules are removed. Add a direct `@shivaedev/effect-contract` dependency if the consuming package does not already declare one. Admin, GitHub, Work Board and Work Fleet public failure types now refer to these shared classes.
- Generated apps use the new imports. The create-app updater applies the starter changes through its usual three-way patch; it does not rewrite imports in app-owned files. Replace both old import paths above in those files when upgrading existing apps.

## 0.3.0 - 2026-10-25

### Added

- Add an explicitly retry-enabled Jobs page and handlers for registered failed originals, with administrator-only RPC access and query invalidation after retry.

## 0.2.0 - 2026-10-25

### Added

- `@shivaedev/admin` provides a query-only Jobs page with explicitly registered queues, payload codecs, health, counts, paginated failed and dead-lettered jobs, and job lookup through the protected admin RPC group. Jobs failures remain declared and do not prevent other pages from serving requests.
- `@shivaedev/effect-pg-boss` job reads accept a queue's name and payload Schema without requiring its worker configuration.

## 0.1.5 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.1.4 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.1.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.1.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.1.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.1.0 - 2026-10-25

### Added

- Declare admin pages with native Effect contracts protected by `AuthenticatedAdmin`, including generated change subscriptions. Merge pages into one registry with unique ids, paths and RPC tags, and register one typed handler Layer per page for the existing RPC host.
