---
"@shivaedev/admin": minor
"@shivaedev/create-app": patch
"@shivaedev/email": minor
"@shivaedev/identity": minor
"@shivaedev/webhooks": patch
---

### Added

- `@shivaedev/admin`: the Jobs page's `admin.jobs.queues` query returns each queue that `pgBossQueues` was given, with its name, label, subject columns and whether it is a schedule. `admin.users.list` also returns the app's `roles`.
- `@shivaedev/email`: `defineEmailQueue` takes a `label` beside the `name`, which the admin Jobs page shows.
- `@shivaedev/identity`: `UserDirectory` has `roles()`, the role names of the app's auth declaration.

### Changed

- `@shivaedev/email`: the Jobs page shows the queue of `authEmailQueue` as "Account emails".
- `@shivaedev/webhooks`: the Jobs page shows the schedule of `webhookReceiptRetention` as "Webhook receipt cleanup".
- `@shivaedev/create-app`: a new app declares its queues once, on the server, and has no `src/admin/foundation.ts`. The notes example goes with its folder.

### Breaking

- `@shivaedev/admin`: `JobsView` and `UsersView` take only `api`, the page's client. The server says which queues, schedules and roles there are.
  - Write `<JobsView api={jobs} />`, and delete `queues`, `schedules` and the lists in the browser that fed them. The view now shows the `label` and `subject` columns of the definitions you pass to `pgBossQueues`, so put yours there. **Run now** appears for every schedule among them, for people whose role grants `RetryJobs`.
  - Write `<UsersView api={users} />`, and delete `roles`, `list`, `deleteUser` and `changeRole` with the action you made for it. `RoleNamesContext` still gives the roles their names.
- `@shivaedev/identity`: your own `UserDirectory` implementation needs `roles`: `roles: () => Effect.succeed(AppAccess.Role.literals)`.
