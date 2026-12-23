---
"@shivaedev/access": minor
"@shivaedev/admin": minor
"@shivaedev/identity": minor
"@shivaedev/quality": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: An app that names its sign-in in its description, `auth: AppAuth`, gets the admin area's Jobs and Sessions pages from the host, and the Users page when the sign-in has roles. The Users page opens for roles that hold `users.read`. A page that a registration also lists is refused at the start: take `Jobs`, `Users` and `Sessions` out of your `admin` lists, and `betterAuthUserDirectory(AppAuth)` out of the services of your web server.
- `@shivaedev/admin`: An `adminScreen(UsersPage, ...)` of your own takes the place of the ready screen for that page. To show other names for roles, put `RoleNamesContext` around the pages in your admin shell.
- `@shivaedev/quality`: `imports/admin-paths` lets the app's `client/modules.ts` import the admin shell, so `adminApp(...)` can stand there and `client/admin/module.ts` can go.
- `@shivaedev/access`: `holders(permission)` of a role set gives the names of the roles that hold a permission.

### Breaking

- `@shivaedev/admin`: `adminApp` adds the ready Jobs, Users and Sessions pages itself. Delete your own screens around `JobsView`, `UsersView` and `SessionsView`, and write `adminApp({ screens: adminScreens, shell: AdminShell })`. The sessions screen signs out a person who ends their own session.
- `@shivaedev/admin`: `pgBossQueues` is gone, and so is its list of queues. An app whose description names `auth` and `jobs` needs nothing in its place: delete the jobs service that you made for the page. An app with its own host writes `services: RegisteredQueues.layer` from `@shivaedev/admin/server/RegisteredQueues.ts` in the registration that lists `Jobs`, and provides the queues with `Layer.succeed(AppQueues, [SendWelcome])` from `@shivaedev/admin/server/AppQueues.ts`.
- `@shivaedev/server`: The Jobs page shows every queue and schedule that a registration lists under `queues`, so list each one there. TypeScript refuses a queue whose payload schema needs a service to decode.
- `@shivaedev/server`: A web server with sessions whose sign-in has roles needs `services: accountDeletion(AppAuth)` in a registration, because the Users page deletes accounts. The compiler names the line when it is missing.
- `@shivaedev/identity`: The `roles` that `betterAuthUserDirectory`, `accountDeletion` and `accountRoleSeed` take need `holders`, so an object `{ grants, Role }` that you made by hand no longer compiles. Pass the role set from `roleSet` itself. The last person who may delete users is protected without a change to your roles.
- `@shivaedev/react`: The `signOut` that an app registers as part of its `auth` is an `Atom.AtomResultFn<void, …>`, as `Atom.fn<void>()` makes it, and the `session` in a registered session is an object with an `id` when it is there.
