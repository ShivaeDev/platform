---
"@shivaedev/admin": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/admin`: `usersScreen`, `jobsScreen` and `sessionsScreen` are the ready pages with their screens. Give them to `adminApp({ screens: [...adminScreens, jobsScreen, sessionsScreen, usersScreen], shell: AdminShell })`, and delete your own screens around `UsersView`, `JobsView` and `SessionsView`. The sessions screen signs out a person who ends their own session. To show other names for roles, put `RoleNamesContext` around the pages in your admin shell.

### Breaking

- `@shivaedev/admin`: `RegisteredQueues.layer` from `@shivaedev/admin/server/RegisteredQueues.ts` replaces `pgBossQueues` and takes no queues. Write `services: RegisteredQueues.layer` in the registration that lists `Jobs`, and delete the jobs service that you made for the page and the code that collected the queues. Without `appModules`, provide the queues with `Layer.succeed(AppQueues, [SendWelcome])` from `@shivaedev/admin/server/AppQueues.ts`.
- `@shivaedev/server`: The Jobs page shows every queue and schedule that a registration lists under `queues`, so list each one there. TypeScript refuses a queue whose payload schema needs a service to decode.
- `@shivaedev/react`: The `signOut` that an app registers as part of its `auth` is an `Atom.AtomResultFn<void, …>`, as `Atom.fn<void>()` makes it, and the `session` in a registered session is an object with an `id` when it is there.
