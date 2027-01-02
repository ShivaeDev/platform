# Changelog

## 0.90.0 - 2027-01-02

### Fixed

- A mistake in an operation is no longer reported a second time in `src/server/main.ts`.

### Breaking

- a prerendered page's address names its parameters as `:code`. The form `$code` is no longer understood.

## 0.89.2 - 2027-01-02

### Fixed

- Forward masked browser traces to the collector as OTLP protobuf so receivers that decode OTLP/JSON ids as base64 keep the page's trace and span ids intact.

## 0.89.1 - 2027-01-02

### Changed

- Update `@shivaedev/admin` from 0.58.9 to 0.58.10.
- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/email` from 0.22.10 to 0.22.11.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/http` from 0.30.0 to 0.30.1.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/jobs` from 0.69.10 to 0.69.11.
- Update `@shivaedev/rate-limit` from 0.12.4 to 0.12.5.
- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.

## 0.89.0 - 2027-01-02

### Changed

- The guides start with jobs in the web server.

### Breaking

- `accountHandOver: FlatHandOver` in a registration becomes `beforeAccountDeletion: handOver`, a function of the person's id. Delete the service around it and its layer, because the function may use everything that the registrations provide.

## 0.88.1 - 2027-01-01

### Changed

- A taken `PORT`, a missing `.env.local` and a seed without its database each say in one line what to do.

## 0.88.0 - 2027-01-01

### Changed

- A host starts faster, because it prepares its operations once instead of eight times.

### Breaking

- `servedGroup(group)` returns the group itself and no Effect, `servedGuards(websocket)` returns the Layer of its guards, and `countOperations` is gone because `servedGroup` does its work.

## 0.87.3 - 2027-01-01

### Changed

- The page of a signed-in person asks for its own code at low priority, so the app's start arrives first and runs while the rest still loads. Marginalia's "Today" opens 0.2 seconds earlier on a slow phone.

## 0.87.2 - 2027-01-01

### Changed

- a live answer costs less than half of the processor time it did, measured with 100 pages on one list. Short messages are packed and unpacked at once.
- The host keeps the keys of every repository, so that the tests can compare them with the database.

## 0.87.1 - 2027-01-01

### Changed

- Every page is compressed on its way to the browser. Until now only scripts and styles were, so a front page with drawings took 160 kB where 36 do.

## 0.87.0 - 2027-01-01

### Added

- The `seed` of `main.ts` runs with everything that the app's modules bring, so demo data is made with the app's own commands.

### Breaking

- `appHost` is gone, and so is an app without accounts. Start with `webHost` and return the `sessions` of `betterAuthMount` from `web`. The option `policy: "loopback"` has no successor.
- An app's description always has `auth` and `jobs`. Where one is missing, add `auth: AppAuth`, what you give to `betterAuthMount`, and `jobs: { runIn: "web" }`. The next deployment creates the tables of the jobs, and from then on the app removes expired sessions, old guests and deleted rows by itself.
- `@effect/platform-node`, `@effect/sql-pg`, `@shivaedev/jobs` and `better-auth` are required peers. An app made with `create-app` has them.

## 0.86.2 - 2027-01-01

### Fixed

- A command that runs when its server is told to stop, as at every deployment, is finished within 20 seconds and answered. Until now it was cut off, and the person read that the connection broke and that it may have worked.

## 0.86.1 - 2027-01-01

### Changed

- Update `@shivaedev/admin` from 0.58.0 to 0.58.1.
- Update `@shivaedev/changes` from 0.20.1 to 0.21.0.
- Update `@shivaedev/contract` from 0.88.0 to 0.89.0.
- Update `@shivaedev/email` from 0.22.1 to 0.22.2.
- Update `@shivaedev/identity` from 0.86.0 to 0.87.0.
- Update `@shivaedev/jobs` from 0.69.2 to 0.69.3.
- Update `@shivaedev/sql` from 0.79.0 to 0.79.1.

## 0.86.0 - 2027-01-01

### Added

- The host does not start while an operation asks for a permission that no role lists, and names it.
- Every answer of the host sends `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`, and over https `Strict-Transport-Security` for a year, on the app's own routes too. A route that sets one of them itself keeps its own.

### Changed

- An open page costs the web server half the memory, 215 KB instead of 422 KB with the starter's list of 20 notes. The server no longer keeps a compressor for each page while nothing is sent.

### Fixed

- Give the type check of a large app room with any number of checkers. An app with about 200 operations could fail with TS2589 at its `satisfies AppDescription` when eight or more shared the work.
- A download from a route that breaks off half way is logged as `Route defect`. Until now nothing told of it, because the answer had already begun. Lines that a route logs, also while it sends a download, carry the route, the `requestId` and the caller. A `requestId` that your own middleware gave a request stays.
- A word in the address of a route, such as `/join/quietriver`, no longer stands in the trace when the request fails. Only words with a digit or a capital were hidden there.
- A value that no longer fits its Schema is logged when a route answers it with 400, as an error for somebody who is signed in and as a warning for a stranger.
- The log line `HTTP request` names the route itself, where a route such as `/api/playerMessages` stood as `/api/:id`.

## 0.85.0 - 2026-12-31

### Added

- The code of the page at an address comes together with the app's own.

## 0.84.2 - 2026-12-31

### Fixed

- Type-check apps with many modules again. Since 0.84.0 the compiler gave up on the host of an app with about 80 operations or more (TS2589), and every story of that app then saw `any`.

## 0.84.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.56.0 to 0.56.1.
- Update `@shivaedev/email` from 0.20.2 to 0.20.3.
- Update `@shivaedev/identity` from 0.84.0 to 0.84.1.

## 0.84.0 - 2026-12-31

### Added

- The metric `sqlStatements` counts what a process has sent to PostgreSQL.

### Changed

- server: an exported trace no longer carries the `client.address` of a request that came from the same machine or through the trusted proxy. A visitor's own address was never exported.
- server: a call by post that is larger than `maxBodySize` is answered with status 413 instead of 400.

### Breaking

- `appHost` no longer takes `config.disablePreemptiveShutdown`, which no app used. Its option types are `HostOptions`, in place of `AppHttpHostOptions` and `HostCoreOptions`.
- `appDatabase` on its own fails with Effect's `ConfigError` when `DATABASE_URL` is wrong. Inside a host the start still stops with `WrongSetting`.
- The type `ModuleLayer` is in `@shivaedev/server/ModuleLayer.ts`, no longer in `AppModule.ts`.

## 0.83.0 - 2026-12-31

### Breaking

- `rpcPath` of a host and `changes` of its database settings are gone. Calls go to `/rpc`, where every client sends them, and the channel for live updates comes from the name of the database. Delete both.

## 0.82.0 - 2026-12-31

### Added

- Name the source file and line of an error in the browser, such as `src/client/notes/NoteCard.tsx:21:9`, in the log, on the Errors page and in the mail. The host never sends the maps.

### Fixed

- Name the refused query and PostgreSQL's hint in logs, traces and on the Errors page, and keep the app's own line there when the stack is long.
- Say why a start or a migration failed in a few lines instead of the database driver's stack.

### Breaking

- A registration has one list, `jobs: [sendWelcome, removeDrafts]`, in place of `jobModule` and its `producer`, `queues` and `workers`. The names of removed queues go under `retiredJobs`. `queues` and `workers` are gone. A Layer that only the worker starts goes into the `jobs.services` of the app's description.

## 0.81.4 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.7 to 0.54.8.
- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/email` from 0.19.13 to 0.19.14.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/http` from 0.26.2 to 0.26.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/jobs` from 0.67.1 to 0.67.2.
- Update `@shivaedev/rate-limit` from 0.11.5 to 0.11.6.
- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.

## 0.81.3 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.6 to 0.54.7.
- Update `@shivaedev/email` from 0.19.12 to 0.19.13.
- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/jobs` from 0.67.0 to 0.67.1.
- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.

## 0.81.2 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.5 to 0.54.6.
- Update `@shivaedev/email` from 0.19.11 to 0.19.12.
- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.

## 0.81.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.4 to 0.54.5.
- Update `@shivaedev/email` from 0.19.10 to 0.19.11.
- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.

## 0.81.0 - 2026-12-31

### Changed

- The app's page asks who is signed in and opens its live connection while its code still loads, so a signed-in person's first visit shows its data two round trips earlier.
- The workers of an app with `auth` in its description can use `OpenSessions`.

### Breaking

- A module of an app with sessions says who may call it, with a `middleware` or a `subject`. Without one its commands were open to everybody, and `webHost` is now a type error that names the calls. Add `middleware: AuthenticatedUser`, or `middleware: MaybeAuthenticated` where a visitor may call too. An app with `policy: "loopback"` changes nothing.

## 0.80.10 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.2 to 0.54.3.
- Update `@shivaedev/contract` from 0.84.0 to 0.84.1.
- Update `@shivaedev/email` from 0.19.8 to 0.19.9.
- Update `@shivaedev/identity` from 0.78.0 to 0.78.1.

## 0.80.9 - 2026-12-31

### Changed

- Opening a live query looks up the session once instead of twice.

## 0.80.8 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.0 to 0.54.1.

## 0.80.7 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.53.6 to 0.54.0.
- Update `@shivaedev/contract` from 0.82.0 to 0.83.0.
- Update `@shivaedev/email` from 0.19.6 to 0.19.7.
- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/http` from 0.26.0 to 0.26.1.
- Update `@shivaedev/identity` from 0.77.0 to 0.77.1.
- Update `@shivaedev/jobs` from 0.66.2 to 0.66.3.
- Update `@shivaedev/rate-limit` from 0.11.3 to 0.11.4.
- Update `@shivaedev/sql` from 0.76.0 to 0.77.0.

## 0.80.6 - 2026-12-30

### Changed

- Update `@shivaedev/email` from 0.19.5 to 0.19.6.

## 0.80.5 - 2026-12-28

### Changed

- Update `@shivaedev/admin` from 0.53.5 to 0.53.6.
- Update `@shivaedev/email` from 0.19.4 to 0.19.5.
- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.

## 0.80.4 - 2026-12-26

### Changed

- Update `@shivaedev/admin` from 0.53.4 to 0.53.5.
- Update `@shivaedev/email` from 0.19.3 to 0.19.4.
- Update `@shivaedev/http` from 0.25.0 to 0.26.0.
- Update `@shivaedev/identity` from 0.76.1 to 0.76.2.

## 0.80.3 - 2026-12-26

### Changed

- Update `@shivaedev/admin` from 0.53.3 to 0.53.4.
- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.
- Update `@shivaedev/email` from 0.19.2 to 0.19.3.
- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.

## 0.80.2 - 2026-12-26

### Fixed

- A large call, such as a message with ten photos, no longer breaks off when its upload takes longer than about seven seconds. While it arrives, the host tells the page every two seconds that it is still there.
- An app with a `maxBodySize` above 16 MiB takes a call that large. Until now 16 MiB was the most, whatever the app allowed.

## 0.80.1 - 2026-12-25

### Changed

- The host sends that copy to every browser that reads brotli. A first opening of the starter loads 45 KB less than with gzip and is about 40 ms faster on 4G. There is nothing to set.

## 0.80.0 - 2026-12-25

### Added

- `linkPreview` takes a `picture`, the address of a picture in your app, so the link to a thing shows its own photo in a chat and not the app's picture.

## 0.79.0 - 2026-12-25

### Added

- An app with `jobs` erases the rows of such a table for good 30 days after somebody deleted them. The Jobs page shows this as **Erase deleted rows**.

## 0.78.0 - 2026-12-25

### Added

- `linkPreview(path, words)` from `@shivaedev/server/linkPreview.ts` gives a page with data, such as an event, a title and a description of its own when its link is pasted into a chat. Return it among the `routes` of the web server.

### Fixed

- a module or an operation with `middleware: permissionMiddleware(YourPermission)` works without anything in its registration. An app that followed the guide and put `permissionLayer` into its `services` did not compile. Remove `permissionLayer` from your registrations; the host brings the check.
- A module with `middleware: AuthenticatedUserWithProviderAccounts` works without anything in its registration. Without `authenticatedUserWithProviderAccountsLayer()` every call of such a module failed with an internal error, and with it in `services`, as the guide said, the app did not compile. If you serve the module through hand-written `handlers` only to merge that layer in, register it as `module` and delete the layer.

### Breaking

- A module's operations use Identity's `OauthGrants` and `UserDirectory` without a line in the registration, so `applicationServices` and `@shivaedev/server/applicationServices.ts` are gone. Delete the field: `{ module: ConnectedClients } satisfies AppModule` is the whole registration of the connected clients. The host still does not compile when the app's sign-in leaves such a service out. A service of your own goes into the registration's `services` or `ports`.

## 0.77.0 - 2026-12-25

### Changed

- `webHost`, and every host that serves sessions, answers for `AuthenticatedUser` itself. An app that also provides `authenticatedUserLayer()` can delete it.

### Breaking

- `MAX_BODY_SIZE` is no longer read. Pass `maxBodySize` to `webHost` instead; without it a body may be 1 MiB large, as before.
- `APP_NAME` is no longer read. The channel for live updates always takes its name from the name of the database, unless `config.changes.channel` names one.
- The variables for traces alone, `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` and `OTEL_EXPORTER_OTLP_TRACES_TIMEOUT`, are no longer read. Set `OTEL_EXPORTER_OTLP_ENDPOINT`, without `/v1/traces`, `OTEL_EXPORTER_OTLP_PROTOCOL` and `OTEL_EXPORTER_OTLP_TIMEOUT`. What Railway sets works as before.
- A service's name comes from `OTEL_SERVICE_NAME` alone, no longer from `service.name` in `OTEL_RESOURCE_ATTRIBUTES`. The other attributes there still arrive.

## 0.76.5 - 2026-12-25

### Changed

- The stored reason of an error starts with the innermost cause, followed by the errors that wrap it.
- The log line of an answer that does not fit its schema has the `userId` of its caller.

## 0.76.4 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.50.7 to 0.50.8.
- Update `@shivaedev/email` from 0.17.8 to 0.17.9.
- Update `@shivaedev/jobs` from 0.63.0 to 0.63.1.

## 0.76.3 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.6 to 0.50.7.
- Update `@shivaedev/email` from 0.17.7 to 0.17.8.
- Update `@shivaedev/identity` from 0.72.2 to 0.72.3.

## 0.76.2 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.5 to 0.50.6.
- Update `@shivaedev/email` from 0.17.6 to 0.17.7.
- Update `@shivaedev/identity` from 0.72.1 to 0.72.2.

## 0.76.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.4 to 0.50.5.
- Update `@shivaedev/email` from 0.17.5 to 0.17.6.
- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.

## 0.76.0 - 2026-12-24

### Breaking

- Remove `config.socketPath` of `appHost`, which served an app on a Unix socket; an app that needs it stays on the last version or carries the code itself, and every other app listens on its port as before.

## 0.75.3 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.2 to 0.50.3.
- Update `@shivaedev/email` from 0.17.3 to 0.17.4.
- Update `@shivaedev/http` from 0.22.2 to 0.23.0.
- Update `@shivaedev/identity` from 0.71.2 to 0.71.3.
- Update `@shivaedev/jobs` from 0.62.9 to 0.63.0.

## 0.75.2 - 2026-12-24

### Changed

- The `seed` command applies the missing migrations before it fills the local database, so `pnpm db:seed` works right after a pull. A database on another machine is refused before anything connects to it.

## 0.75.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.0 to 0.50.1.
- Update `@shivaedev/contract` from 0.78.0 to 0.79.0.
- Update `@shivaedev/email` from 0.17.1 to 0.17.2.
- Update `@shivaedev/identity` from 0.71.0 to 0.71.1.
- Update `@shivaedev/jobs` from 0.62.7 to 0.62.8.
- Update `@shivaedev/sql` from 0.71.0 to 0.72.0.

## 0.75.0 - 2026-12-24

### Fixed

- An address of the app answers a chat that accepts anything with the app's page instead of a 404. Update it together with `@shivaedev/build`.
- The Jobs page lists the queue **Mail new errors**. Until now, when the mail provider refused the mail about a new error, no page said so.

## 0.74.0 - 2026-12-24

### Added

- The worker brings `UserDirectory`, as the web server does, so a job can look up the address and name of the person it mails. Remove `betterAuthUserDirectory(...)` from the `services` of your `jobs`.
- When the server turns away a call because it no longer has the operation or cannot read its payload, it logs an error with the operation's name and the reason, never the content. The call of an installed app that is older than the server is now on the Errors page and in its mail. It failed there without a word before.
- Pages for visitors and invitations go to visitors as the build wrote them, and somebody who is signed in gets the app at the same address.

### Changed

- The operations of a module may use `SessionPolicy`, which the host provides.
- One failure with two reasons is two errors on the Errors page and in the mail, such as an `AiError` for an overloaded assistant and one for a used-up credit. Errors that carry such a reason are listed and mailed once more after the update.
- The Errors page and the mail say on which page of the app a signed-in person's browser error happened, without the query of its address. The same message on two pages is two errors. Reports without a sign-in stay one error.
- The error mail is written by the same letter as every other mail. Its list has dashes in place of bullets.

### Breaking

- Needs pages from this version of `@shivaedev/build`. Build the app again when you update.

## 0.73.0 - 2026-12-24

### Added

- An app with guests erases them and all they own a day after they came.

## 0.72.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.47.0 to 0.47.1.

## 0.72.0 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.46.0 to 0.47.0.
- Update `@shivaedev/email` from 0.16.2 to 0.16.3.
- Update `@shivaedev/identity` from 0.67.1 to 0.68.0.

## 0.71.0 - 2026-12-24

### Added

- Serve the pictures, the previews of invitations, `/sitemap.xml` and `/robots.txt`, all with the app's address from `PUBLIC_URL`, which a build no longer needs.
- a browser's error report may carry an `id`, which the log keeps as the request id.

## 0.70.0 - 2026-12-24

### Added

- In an app whose sign-in has roles, the host counts for each person and day which operations they use: the name and how often, never the payload. Nobody waits for the write. The rows of a person are kept for 90 days and go with their account; the numbers of the day stay. Run the app's migration step to add the tables `app_usage` and `app_usage_days`.
- `countUsage(name, amount)` from `@shivaedev/server/countUsage.ts` adds a number of the app's own for the person who is calling, such as the answers of an assistant or their cost.

### Changed

- The Jobs page no longer lists "Mail new errors", the host's own queue. In an app without a mailer that row never did anything. In an app with one, the mail still goes out, and one that cannot be sent shows up on the Errors page.

## 0.69.0 - 2026-12-24

### Breaking

- `requestServices` is gone from modules and from `appHost`. Move the work of such a service into the operation that called it, and yield the caller there: `*run() { return yield* (yield* Visit).read(); }` becomes `*run() { const { id } = yield* SessionUser; … }`. What several operations share is an `Effect.fn` beside them, which yields the caller too.

## 0.68.0 - 2026-12-23

### Added

- An app whose `auth` has roles records every line logged at Error or above in the table `app_errors`. Run your migrate step once with the new version; it creates the table, and the web server does not start without it. Five minutes after a new error, everybody whose role has `ReadErrors` gets one mail about it, when `jobs.services` has the `Mailer` of `@shivaedev/email`.

### Fixed

- a call whose answer does not fit its schema, such as an invalid date, is logged as `RPC defect` with the operation and the field, never the value. Before, the person saw a failed page and the log said nothing.

## 0.67.4 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.42.1 to 0.43.0.
- Update `@shivaedev/contract` from 0.75.3 to 0.76.0.
- Update `@shivaedev/identity` from 0.64.3 to 0.65.0.
- Update `@shivaedev/jobs` from 0.62.3 to 0.62.4.
- Update `@shivaedev/sql` from 0.68.3 to 0.69.0.

## 0.67.3 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.42.0 to 0.42.1.
- Update `@shivaedev/contract` from 0.75.2 to 0.75.3.
- Update `@shivaedev/identity` from 0.64.2 to 0.64.3.
- Update `@shivaedev/jobs` from 0.62.2 to 0.62.3.
- Update `@shivaedev/sql` from 0.68.2 to 0.68.3.

## 0.67.2 - 2026-12-23

### Changed

- what the app sends over its WebSocket is compressed for every browser that accepts it, so screens with much data load faster on a slow connection. Each open page takes about 0.5 MB more memory on the server.

## 0.67.1 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.2 to 0.41.3.
- Update `@shivaedev/changes` from 0.17.0 to 0.18.0.
- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.
- Update `@shivaedev/jobs` from 0.62.0 to 0.62.1.
- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.

## 0.67.0 - 2026-12-23

### Added

- `node src/server/main.ts auth-migration` prints the migration that the sign-in needs, from the `auth` of the description. Without a command, `main.ts` lists what the app has.

### Fixed

- when a route of your own crashes, the log has the reason. `Route defect` carries the `requestId` and route of the request's line, with secrets masked. Before, the log had only the status 500.
- an app without admin pages runs without `@shivaedev/admin`, so the install that the README names is enough.
- a release that migrates the database and then never starts its worker, or whose worker fails, no longer keeps the jobs of the running release paused. The queues belong to the release whose running worker started last, and not to the one that migrated last. A worker with an id that the migration did not have no longer waits for good, and going back to an older release needs no migration. Run `pnpm migrate` once with this version, as every deployment does: a worker that finds the old table waits and names the missing column.

### Breaking

- the web server deletes accounts by itself, with the sign-in that `web.ts` mounts, so it knows the tables of every plugin that runs. Delete `services: accountDeletion(auth)` from your registration and the import from `@shivaedev/identity/server/better-auth/accountDeletion.ts`, which is gone. `{ module: Account }` is all that lets people delete their own account, and an app that only has the Users page needs no registration for it. A worker has no `AccountDeletion`.
- an app that hands data over before an account goes names the service in the registration: `services: accountDeletion(auth, { handOver: HouseholdHandOver }).pipe(Layer.provide(HouseholdHandOver.layer))` becomes `accountHandOver: HouseholdHandOver, services: HouseholdHandOver.layer`. Several registrations can each name one, and all of them run in the deletion's transaction.
- `web` returns the sessions themselves: `sessions: Layer.succeed(SessionPolicy, mounted.sessions)` becomes `sessions: mounted.sessions`. An app that builds its sessions without `betterAuthMount` and lets people delete accounts gives them an `accountDeletion` Layer.
- **an app that keeps its jobs in its own PostgreSQL schema moves the name to `jobs.schema` in its description, or the jobs that wait at the moment of the update stay behind in the old tables.** Delete `pgBossSchema()` from your registration. The description brings pg-boss's connection and tables itself:

  ```ts
  // before
  jobs: { client: pgBossLayer({ max: 4, schema: "club_jobs" }), runIn: "worker" },
  // after
  jobs: { maxConnections: 4, runIn: "worker", schema: "club_jobs" },
  ```

  An app without its own schema name writes only `jobs: { runIn: "worker" }`. The jobs use `DATABASE_URL`, as the app does. A test that gave `client` its own `JobsClientFactory` puts that Layer in `replacements`.
- one file starts everything. Write `src/server/main.ts`:

  ```ts
  import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";
  import { Owner } from "#roles/Owner.ts";

  appCommands({
  	admin: Owner.name,
  	app: () => import("#server/app.ts"),
  	seed: () => import("#server/seed.ts"),
  	web: () => import("#server/web.ts"),
  });
  ```

  Leave out `admin` or `seed` if your app has no such thing. Then replace these scripts, whose names stay the same:

  ```json
  "admin:create": "node src/server/main.ts admin",
  "db:seed": "node src/server/main.ts seed",
  "db:setup": "node src/server/main.ts setup",
  "dev": "shivaedev-build dev",
  "migrate": "node src/server/main.ts migrate",
  "start": "node src/server/main.ts start",
  "worker": "node src/server/main.ts worker",
  ```

  Delete `server.ts`, `worker.ts`, `migrate.ts`, `dev.ts`, `setup-database.ts`, `run-seed.ts`, `admin/create.ts`, `admin/run.ts` and `writeAuthMigration.ts` from `src/server`. The commands read `.env.local` themselves. `setupDatabases` now takes the arguments of the command.

## 0.66.1 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.0 to 0.41.1.
- Update `@shivaedev/identity` from 0.63.0 to 0.63.1.

## 0.66.0 - 2026-12-23

### Added

- An app that names its sign-in in its description, `auth: AppAuth`, has its expired sessions removed every day at midnight UTC in the process that runs its jobs. The Jobs page that the host serves lists it as "Sweep expired auth sessions" with its **Run now** button. Delete your own schedule named `sweep-expired-auth-sessions` when you add the line, because the framework uses that name.
- `setupDatabases` takes `--fresh` from the command line, so `pnpm db:setup --fresh` empties your local development database. The test database stays, and a database on another machine is refused.
- An app whose description names a sign-in with roles, `auth: AppAuth`, gets the admin area's Jobs, Sessions and Users pages from the host. The Users page opens for roles that hold `users.read`. A page that a registration also lists is refused at the start: take `Jobs`, `Users` and `Sessions` out of your `admin` lists, and `betterAuthUserDirectory(AppAuth)` out of the services of your web server.

### Changed

- a web server that runs no jobs starts without the warning about a missing `RAILWAY_GIT_COMMIT_SHA`.
- when a command is saved but its declared changes cannot be sent, the server logs one error, and open pages show the change when they next read.

### Fixed

- workers also start again when the database went away just while the process checked its release. Before, the check could stop for good, and jobs waited until a restart.
- The host's own traces mask the ids in the addresses on a span's links, in lists and in nested values, as they already did on the span itself.
- A page's trace masks the codes and tokens in the names of its spans and events, and the ids in a list of addresses.
- a public file with a size or a date in its name, such as `icon-maskable-192.png`, is asked for again on each visit. The browser used to keep it for a year. Only files in `assets/` with a hash in their name are kept.

### Breaking

- `runDevelopment` moved to `@shivaedev/build/adapters/runDevelopment.ts`, and it prepares and migrates the databases itself. In `src/server/dev.ts`, change the import, delete `conditions` if you pass it, and add `setup: "src/server/setup-database.ts"` and `migrate: "src/server/migrate.ts"`. In `package.json`, let `dev` be only `node --env-file-if-exists=.env.local src/server/dev.ts`.
- `appHost` takes no `config.buildVersion`, and `platform.hostVersion.watch` names the script of the page in `assets`. Serve your pages through `assets`; a host that serves them with a route of its own announces nothing.
- the host no longer provides a rate limit store. Limits on sign-in and in operations are counted in the application's database.
- `config.changes` of `appDatabase` takes only `channel`.
- The Jobs page shows every queue and schedule that a registration lists under `queues`, so list each one there. TypeScript refuses a queue whose payload schema needs a service to decode.
- A web server with sessions whose sign-in has roles needs `services: accountDeletion(AppAuth)` in a registration, because the Users page deletes accounts. The compiler names the line when it is missing.
- `rerunQuery` is gone from the exports. The host reruns the queries of an open page itself, so an app that used it deletes the import and serves its contract with `webHost`.
- `assets` takes only `root`, and an address that is no file always opens the app. Write `assets: { root: "dist" }` for `assets: { root: "dist", spa: true }`. `index`, `mimeTypes` and `prefix` are gone: name the page `index.html` and serve it at `/`.
- what `web` returns takes no `rpcPath`. Calls answer at `/rpc`, where the client sends them, so an API of your own moves to another address.
- `appHost` takes no `preflight`. Name it in the app's description, for `webHost` and `workerHost`.
- `PLATFORM_TRACE_INDEXED_ATTRIBUTES` and the `indexedAttributes` of `localTracing` are gone. Every attribute is in `data`: `SELECT DISTINCT trace_id FROM spans WHERE data ->> '$.attributes.orderId' = 'order-42'`.
- `PLATFORM_TRACE_STORE` is gone. `pnpm dev` writes its traces to `node_modules/.cache/@shivaedev/server/traces.db`.
- the types `EffectServices`, `HostPreflight` and `HttpHostFactory` are gone.

## 0.65.0 - 2026-12-23

### Added

- you describe an app once, in an `AppDescription`, and its web server, worker and migration start from it: `start(webHost(app, web))`, `start(workerHost(app))` and `NodeRuntime.runMain(migrateApp(app))`. The host gives the database connections their names, the snake_case client, the release from `RAILWAY_GIT_COMMIT_SHA`, `memoryStore` and `AuthenticatedUser`. [Start your app](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app) shows the files.
- `PUBLIC_URL=http://<address>:5173 pnpm dev`, with your computer's address in your home network, opens the app on a phone. Everybody in that network can then open it.
- Each request that is refused for where it comes from leaves one warning in the log, with its origin and the reason, such as a proxy that `TRUSTED_PROXY` does not name.

### Changed

- while the session store is down, an error that a page reports is refused with 503, where it was logged without the person's id. `/` waits for the answer of a slow session store, where it showed the app after one second.
- `setupDatabases` prints the names of the databases that it prepared.

### Fixed

- A host without a database confirms the commands and catch-ups of its clients' live queries, so its clients no longer wait for it forever.
- The failures of the host's own RPCs, such as a catch-up, reach the client as the typed failure they are. They were masked as a whole, which no client could read.

### Breaking

- `appHost` has no `admin` option and `appModules` returns no `admin`. Remove `admin: modules.admin` from the host. The types `HostAdmin` and `HostPolicy` are gone; use `HostSessions` for the latter.
- `servedHandlers` requires `LiveServer` from `@shivaedev/contract/live-server/service.ts`. `appHost` provides it, with or without a database; handlers served outside `appHost` provide `liveServerLayer` from `@shivaedev/contract/live-server/layer.ts` with `Reactivity.layer`.
- `appHost` is gone from `appDatabase.ts`. Write the description and call `webHost(app, web)`:
  - What `application` returned, or `routes`, `assets`, `aliasHosts`, `rpcPath` and `sessions`, is now what the Effect `web` returns. `services` there holds only what the web server alone needs; the services of the modules come with `modules`.
  - `modules` takes the result of `appModules(...)` as it is, without `yield*` or a spread. A single `group` with `handlers` becomes a module.
  - `postgresSettings` is `database.settings`, `migrations.table` is `database.migrationsTable` and `config.maxConnections` is `database.maxConnections`. Keep the name of your table: under another name every migration runs again.
  - `config.sensitiveKeys` is `sensitiveKeys`. `config.host`, `config.port` and `config.databaseUrl` are the variables `HOST`, `PORT` and `DATABASE_URL`; a test sets them with Effect's `ConfigProvider`. `config.buildVersion` and `migrations.release` come from `RAILWAY_GIT_COMMIT_SHA`. `config.applicationName` is gone.
  - No host migrates as it starts. Run `migrateApp(app)` before the deployment.
  - An app without a database keeps `appHost` from `appHost.ts`.
- `workerHost` takes the description alone. `workers` and `services` come from the modules; what only the jobs need, such as the mailer, goes into `jobs.services`. An app that runs its jobs in the web server sets `jobs.runIn: "web"` and no longer merges `modules.workers` into its services.
- the hosts always read and write snake_case columns. An app with quoted camelCase columns renames them in a migration first.
- `appModules` no longer takes `replacements`. Start the test host from `{ ...app, replacements }`.
- `browserErrors` and `browserTraces` are gone from every host. Delete them. A host always takes both kinds of reports, writes each error to its log and adds the user's id when somebody is signed in. It no longer refuses the reports of somebody who is signed out.
- `AppHostInput.ts` and `AppHostFactory.ts` are gone. An app has no use for these types; `AppDescription` and `WebOptions` take their place.
- The `admin` part of a registration lists modules, as in `admin: [Users, Jobs, Sessions]`.

## 0.64.0 - 2026-12-22

### Added

- A missing or malformed setting stops the host, the worker and the migration with one line in the log in place of a stack, such as `DATABASE_URL is not set` or `MAX_BODY_SIZE needs a finite number`. The line never holds the value. The start needs no change: `NodeRuntime.runMain` prints the new `WrongSetting` failure this way.

### Changed

- `publishCommand` announces what a command changed only where the host provides both `Reactivity` and `LiveServer`. Before, `Reactivity` alone was enough. Every host that `appHost` builds provides both or neither.
- `development` and `runDevelopment` restart the server and the worker about half a second sooner after a saved file, because Node reads the code it compiled before. The compiled code lies in Node's own folder in the system's temporary directory. A `NODE_COMPILE_CACHE` that you set is kept.
- use Effect's own timeout in place of the helper removed from `@shivaedev/http`.

### Fixed

- An app that is open on a phone asks its person to sign in when a reconnect finds the session ended. It used to stay on "reconnecting" until the person left the app and came back.
- A page that opens while the session store is down gets `AuthUnavailable` as the answer to its calls. Its socket used to be refused before the first call, which left the page with a connection error that named no reason. In the same way, a page at an address that the session policy does not trust gets `Forbidden` with its reason as the answer to each call and live view, instead of a refused socket.

### Breaking

- The host's `assets` option takes only the options object, no longer a folder name. Write `assets: { root: "./public" }` instead of `assets: "./public"`.
- `SESSION_LOOKUP_TIMEOUT` is no longer exported from `@shivaedev/server/prerenderedPages.ts`. The welcome page still waits one second for the session store.
- A host without a database serves every contract's `$changes` stream itself, as a host with a database already did. It no longer uses a `$changes` handler that the application passes. Remove that handler and pass the handlers of `Api.application`. An application that must answer `$changes` itself serves the contract on its own RPC server.
- The host no longer closes a phone's open socket when its session ends, and a socket whose first frame names an ended or unknown session opens. Each call and live query on it answers `Unauthorized`, or `AuthUnavailable` while the session storage is down, as in a browser. Code that waited for close code 1011, or for 1008 after a sign-out, reads those failures instead.
- `hostAssets` and its module are gone. Take `hostAssets({ root: "dist", spa: true })` out of `routes` and give the host the same options as `assets: { root: "dist", spa: true }`. With a deferred `application`, `assets` goes beside `routes` in what it returns.
- The type `AppLocalHostOptions` is gone. Pass the options to `appHost` with `policy: "loopback"`, which checks them.
- A setting that has the wrong form fails the start with `WrongSetting` from `@shivaedev/server/WrongSetting.ts`, where it failed with Effect's `ConfigError`. Code that catches `ConfigError` around a host catches `WrongSetting` too. A `DATABASE_URL` that is no URL and a `PORT` outside 0 to 65535 fail this way before anything uses them.

## 0.63.0 - 2026-12-22

### Changed

- `browserErrorRoute` is no longer documented for use on its own. Set `browserErrors` on `appHost`, which serves the route with the host's sessions and proxy trust.

### Fixed

- A host that stops while it is still sending an answer closes that connection as soon as the answer is out. It used to wait until the visitor left or Node's keep-alive limit passed, up to about six seconds on a deploy or restart.

### Breaking

- `nodeHttpServer` moved out of `adapters/`. Import it from `@shivaedev/server/nodeHttpServer.ts` instead of `@shivaedev/server/adapters/nodeHttpServer.ts`.
- An open RPC socket always checks its session again every 30 seconds. Delete `streamRevalidationInterval` from the session policy you give the host.
- The listener connection has no setting of its own: `LISTEN_DATABASE_URL` and `config.listenDatabaseUrl` are gone. `DATABASE_URL` must be a direct or session-mode connection; the listener keeps one connection of that pool. Behind a transaction pooler the host refuses to start and names the setting.
- `publicConfigLayer` is gone. Read the public values in that query's handler.

## 0.62.1 - 2026-12-22

### Changed

- Update `@shivaedev/admin` from 0.37.5 to 0.37.6.
- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.

## 0.62.0 - 2026-12-22

### Changed

- The warning for an oversized socket message no longer carries `rpc.messageSize`, which always read `unknown`. `rpc.maxBodySize` and `url.path` stay.
- In a working directory without a `node_modules` folder, each development start now records its traces to a new temporary folder, and the log line at startup names the file. Before, the folder stayed the same across restarts. Set `PLATFORM_TRACE_STORE` to keep one file.

### Fixed

- A crash in an RPC middleware fails only its own call, and the client gets `InternalServerError`, as it does when a handler crashes. The client used to get the crash's name and message, and every other call on the same connection failed with it.

### Breaking

- `adapters/makePlatformRuntime.ts` is gone. It carried Effect services into hosts outside Platform. Make the runtime with Effect's `ManagedRuntime.make(layer)`, which has the same `runPromise`, `runPromiseExit`, `contextEffect` and `dispose`. A Promise callback that needs the services of its request takes them with `Effect.context()` and runs with `Effect.runPromiseWith(services)`.
- `subscriptionSignal.ts` is gone. It joined the abort signals of a request that a host outside Platform served. `appHost` interrupts a handler when its client disconnects; elsewhere join signals with `AbortSignal.any`.
- `MAX_BODY_SIZE` and `config.maxBodySize` take 1 to 2147483647 bytes, and any other value stops the start with a config error. Zero used to refuse every call, and a larger number was accepted. Set the size of the largest call you want to allow.
- `trustedOrigin.ts` is gone. Its `trustedOrigin(origin, trusted)` is `trusted.includes(origin)`.

## 0.61.1 - 2026-12-22

### Changed

- Update `@shivaedev/admin` from 0.37.3 to 0.37.4.
- Update `@shivaedev/contract` from 0.69.2 to 0.70.0.
- Update `@shivaedev/identity` from 0.57.0 to 0.57.1.

## 0.61.0 - 2026-12-22

### Breaking

- The `better-auth` peer moves from 1.7.29 to 1.7.30. Install `better-auth@1.7.30`.

## 0.60.2 - 2026-12-21

### Changed

- Update `@shivaedev/admin` from 0.37.1 to 0.37.2.

## 0.60.1 - 2026-12-21

### Changed

- Update `@shivaedev/admin` from 0.37.0 to 0.37.1.
- Update `@shivaedev/http` from 0.17.0 to 0.18.0.
- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.

## 0.60.0 - 2026-12-21

### Fixed

- a request to a prerendered `/` that carries cookies waits at most one second for the session lookup and then serves the app shell, which checks the session again in the browser, so a slow auth database no longer holds back the page.

### Breaking

- `appHost({ migrations, postgresSettings, application })` refuses HTTP host options beside `application`, such as `aliasHosts`, `assets`, `browserTraces`, `routes`, `sessions`, `policy` or HTTP `config` keys, as a type error. The host never read them there and served only the options the `application` Effect returns, so an alias host or asset root given beside it was silently dropped. Move each such option into the object the `application` Effect returns; `config.sensitiveKeys` and the database `config` stay beside `application`.

## 0.59.0 - 2026-12-21

### Added

- `appHost({ aliasHosts: ["example.com"] })` permanently redirects requests for those hosts to the same path and query on `PUBLIC_URL` and never serves the app there. Paths under `/.well-known/`, such as the phone-app association files, are still answered on the alias, and a missing one is not found instead of the SPA's page. Each entry must be a bare lowercase host name, or startup fails with `InvalidAliasHost`, and a trailing dot names the same host. The alias is read from the first `X-Forwarded-Host` value only from a trusted proxy.

### Changed

- server spans no longer export a `client.address` that is neither loopback nor the trusted proxy.

### Fixed

- every log, error report and span of an RPC shows its payload only as `<redacted>`, while the local developer trace store keeps masking it field by field. Server spans show the matched route, or the path with each identifier masked, in `url.path` and `url.full`, also for pages and requests no route matches. Every span, log and error report made while serving a request masks that request's path, raw and decoded, in its name, attributes, events, status and exception events, and masks a request target no URL parser reads whole, so a log, child span or failure that repeats it is exported masked however spans are batched. Address attributes show their ids masked on every span and span event. A browser error report's page address, and the addresses and quoted text of browser spans, are masked the same way.

### Breaking

- `safeOtlpSerialization` from `safeOtlpSerialization.ts` is now a function that takes the trusted proxy check and returns the serialization layer. Replace `safeOtlpSerialization` with `safeOtlpSerialization(trustedPeer)`, where `trustedPeer(address)` answers whether an address is the trusted proxy; `() => false` keeps every visitor address out of server spans.

## 0.58.9 - 2026-12-16

### Changed

- Update `@shivaedev/admin` from 0.36.8 to 0.36.9.
- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.

## 0.58.8 - 2026-12-15

### Changed

- Update `@shivaedev/admin` from 0.36.7 to 0.36.8.
- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.
- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.

## 0.58.7 - 2026-12-15

### Changed

- Update `@shivaedev/admin` from 0.36.6 to 0.36.7.
- Update `@shivaedev/contract` from 0.67.0 to 0.68.0.
- Update `@shivaedev/identity` from 0.55.5 to 0.55.6.

## 0.58.6 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.5 to 0.36.6.
- Update `@shivaedev/identity` from 0.55.4 to 0.55.5.

## 0.58.5 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.4 to 0.36.5.
- Update `@shivaedev/identity` from 0.55.3 to 0.55.4.

## 0.58.4 - 2026-12-14

### Fixed

- The host's browser error and trace routes accept the origins that the session policy lists in `nativeOrigins`. They answered those origins with 403.

## 0.58.3 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.2 to 0.36.3.

## 0.58.2 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.1 to 0.36.2.
- Update `@shivaedev/identity` from 0.55.1 to 0.55.2.

## 0.58.1 - 2026-12-13

### Changed

- Update `@shivaedev/admin` from 0.36.0 to 0.36.1.
- Update `@shivaedev/contract` from 0.66.2 to 0.66.3.
- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/http` from 0.16.2 to 0.16.3.
- Update `@shivaedev/identity` from 0.55.0 to 0.55.1.
- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.

## 0.58.0 - 2026-12-12

### Added

- `development` and `runDevelopment` accept an application without a `worker` entry point, such as one that runs its jobs in the web process. They then start only the server and Vite.

## 0.57.2 - 2026-12-10

### Changed

- Update `@shivaedev/admin` from 0.35.0 to 0.36.0.

## 0.57.1 - 2026-12-10

### Changed

- Update `@shivaedev/admin` from 0.34.0 to 0.35.0.

## 0.57.0 - 2026-12-10

### Added

- `appHost` takes `admin`, the `admin` part `appModules` returns, and mounts its document guard in front of the application's document routes: a `GET` or `HEAD` under `/admin` needs the matched page's permission, `/admin` and `/admin/` need any page's permission, and an unknown admin path answers an uncacheable 404.

### Breaking

- `AppModule.admin` is a list of `serveAdminPage` results instead of a `registerAdmin` result, and `modules.admin` is `{ documents, pages }` instead of a merged registration. `DuplicateModuleQueue`'s `firstAdminPage` and `secondAdminPage` now carry the page's path instead of its id.

## 0.56.4 - 2026-12-09

### Changed

- Update `@shivaedev/admin` from 0.33.3 to 0.33.4.

## 0.56.3 - 2026-12-09

### Changed

- Update `@shivaedev/admin` from 0.33.2 to 0.33.3.

## 0.56.2 - 2026-12-09

### Changed

- Update `@shivaedev/admin` from 0.33.1 to 0.33.2.
- Update `@shivaedev/contract` from 0.66.1 to 0.66.2.
- Update `@shivaedev/errors` from 0.20.0 to 0.21.0.
- Update `@shivaedev/http` from 0.16.1 to 0.16.2.
- Update `@shivaedev/identity` from 0.53.1 to 0.54.0.
- Update `@shivaedev/sql` from 0.62.1 to 0.63.0.

## 0.56.1 - 2026-12-08

### Changed

- Update `@shivaedev/admin` from 0.33.0 to 0.33.1.
- Update `@shivaedev/contract` from 0.66.0 to 0.66.1.
- Update `@shivaedev/identity` from 0.53.0 to 0.53.1.

## 0.56.0 - 2026-12-08

### Added

- `rpcHandlers(group, handlers)` from `rpcHandlers.ts` builds a group's handler Layer, as `toLayer` does, whose handlers may fail with anything, a `SqlError` for a lost connection included, as MCP's `toolHandlers` handlers may. The host's boundary answers each undeclared failure, a retryable one with `ServiceUnavailable` and any other with `InternalServerError`.

### Fixed

- `appHost` from `@shivaedev/server/appDatabase.ts` now provides its `HostClientAddress` to the `/rpc` WebSocket upgrade, so a session opened over the socket sees the host's `TRUSTED_PROXY`.

### Breaking

- `appHost` runs every served handler and live `$changes` subscription inside its one boundary, for reads and live reruns alike. A defect or undeclared failure in a hand-written `contract()` handler answers `InternalServerError` in the application's `BoundaryWording` instead of reaching the client as a defect with its message, and a retryable one answers `ServiceUnavailable`. The RPC span keeps the original exception, masked by the host's redaction policy. A native RPC whose error schema cannot carry `InternalServerError` answers an unexpected failure with an encode failure that carries none of its message, and the host reports both. No migration is needed beyond the `@shivaedev/errors` entry above.
- `hostApplicationRoutes(routes, bodySize)` from `@shivaedev/server/hostApplicationRoutes.ts` no longer takes client-address options or provides `HostClientAddress`; a host composed below `appHost` provides `HostClientAddress` to every route with a global middleware.

## 0.55.0 - 2026-12-08

### Breaking

- `config` on `appHost` and `appDatabase` (`HostCoreOptions` in `@shivaedev/server/hostOptions.ts`) no longer takes `trustedProxy`. Set the `TRUSTED_PROXY` environment variable to the same addresses or CIDR ranges instead. `hostTransport` from `@shivaedev/server/hostTransport.ts` reads only `TRUSTED_PROXY`, and the `TrustedProxyRequired` message names only that setting. The `HostClientAddress` that `appHost` provides to its routes, which `@shivaedev/identity` 0.51.0's auth mount reads, now comes from `TRUSTED_PROXY` and `AUTH_CLIENT_IP_HEADER` only; the `trustedProxy` option that 0.51.0's notes name is gone.
- `AssetOptions` from `@shivaedev/server/AssetOptions.ts`, the `assets` option of `appHost` and `hostAssets`, no longer takes `cacheControl` or `documentHeaders`. Delete them; HTML answers `no-store` with `frame-ancestors 'none'` and `X-Frame-Options: DENY`, fingerprinted assets `public, max-age=31536000, immutable` and other files `no-cache`.
- `@shivaedev/server/assetHeaders.ts` no longer exports `documentHeaders`. `assetHeaders(options, file, pathname)` is now `assetHeaders(options, file)`, and `pageHeaders(options, pathname)` is now `pageHeaders(pathname)`.
- `MigrationOptions` from `@shivaedev/server/MigrationOptions.ts`, the `migrations` option of `appDatabase`, `appHost` and `workerHost`, no longer takes `waitTimeout` or `progressInterval`. Delete them; `"wait"` mode fails after five minutes behind and logs `Still waiting for database migrations` every 30 seconds.
- `localTracing` from `@shivaedev/server/localTracing.ts` and its `LocalTracingOptions` no longer take `retainedRuns` or `flushInterval`. Delete them; the recorder keeps the five latest finished runs and writes pending spans every second.

## 0.54.0 - 2026-12-08

### Added

- the `services` Layer that `appModules` returns now provides the application's `BoundaryWording`, so routes on the same host, such as MCP tools, read the wording given to `appModules` without providing it again.

### Changed

- the browser trace route reads its body through `@shivaedev/http`'s `readBoundedBody`, so a browser export over 512 KiB is refused like every other oversized request body, with 413 and the problem detail "Request bodies are limited to 524288 bytes".

### Breaking

- `redactingDiagnostics` moves from `@shivaedev/server/adapters/redactingDiagnostics.ts` to `@shivaedev/server/redactingDiagnostics.ts`. Update the import path.
- import `fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` instead of `@shivaedev/server/fetchRoute.ts`. Its span is now `Http.fetchRoute`.

## 0.53.1 - 2026-12-08

### Changed

- Update `@shivaedev/admin` from 0.31.1 to 0.31.2.
- Update `@shivaedev/changes` from 0.14.4 to 0.15.0.
- Update `@shivaedev/contract` from 0.63.0 to 0.63.1.
- Update `@shivaedev/identity` from 0.49.0 to 0.50.0.
- Update `@shivaedev/sql` from 0.62.0 to 0.62.1.

## 0.53.0 - 2026-12-08

### Changed

- starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.

### Breaking

- `config` on `appHost` and `appDatabase` no longer takes `connectRetrySchedule`, `acquireTimeout` or `transformJson`. Delete them; the fixed values are those of sql's `postgresLayer` above.
- `appHost` answers CORS for everything it serves through one middleware, and an application route no longer declares its own. It covers `/rpc`, `/api/auth`, application routes, `fetchRoute` handlers, mounted package routes such as webhooks and host routes such as `/health`. An origin in identity's `trustedOrigins` on `SessionPolicy.origin` receives its exact value with credentials. An origin in `SessionPolicy.nativeOrigins` receives it without credentials, with `set-auth-token` exposed and the browser's cookie removed from the request. Either origin's preflight is answered without running the handler, for `GET`, `HEAD`, `PUT`, `PATCH`, `POST` and `DELETE` and the headers it asks for, so a route registered only for `GET` needs no `OPTIONS` route; `/rpc` and `/api/auth` now answer with that same list instead of `POST` or `GET, POST` and a fixed header list. Any other foreign origin's preflight receives 403, and its actual request reaches the handler with no CORS headers. A route that served public CORS, such as `allowedOrigins: ["*"]`, now answers only those origins, and an existing API mounted at `/rpc` without a group no longer answers foreign preflights itself. `nativeClientOrigins` from `@shivaedev/server/nativeClientOrigins.ts` and `trustedOriginsCors` are removed. To migrate an application route that answered CORS itself:
  1. Delete `HttpMiddleware.cors`, `trustedOriginsCors` and the route's own origin list.
  2. List each browser origin that calls it in identity's `trustedOrigins`, and each bundled client origin in the auth declaration's `nativeOrigins`.
  3. Serve the route through `routes` as a native `HttpRouter` route or with `fetchRoute`; drop any `OPTIONS` registration that existed only for preflight.
- the host follows the same rule. `makePlatformRuntime` honors `developmentCacheKey` only under `NODE_ENV=development` or `test`, so an unset `NODE_ENV` or `staging` no longer shares cached runtimes; local trace storage stays limited to `NODE_ENV=development`. Set `NODE_ENV` explicitly where a process relied on an unset value to cache its runtime.

## 0.52.0 - 2026-12-07

### Added

- `fetchRoute(handle)` mounts a Fetch API handler as a native route. The handler receives the Web `Request` with the host's body limit applied, and the client address resolved with the host's `trustedProxy`. Interrupting the route aborts the request's signal.
- `trustedOriginsCors({ methods, headers?, exposedHeaders?, maxAge? })` from `@shivaedev/server/trustedOriginsCors.ts` lets an application route answer credentialed CORS for the session policy's `trustedOrigins`, the list the host already uses for RPC and auth. Provide it to the routes that opt in. A trusted origin receives its exact origin and credentials, and its preflight is answered without running the handler. Another origin's preflight receives 403, and its actual request reaches the handler with no CORS headers.

### Changed

- browser error and trace reports are rate limited per client address from the shared resolver. Behind a trusted proxy they now key on `AUTH_CLIENT_IP_HEADER`, which defaults to `x-forwarded-for`, instead of always reading `x-real-ip`. The Railway deployment already sets `AUTH_CLIENT_IP_HEADER=x-real-ip`.

### Fixed

- `fetchRoute` resolves the client from `AUTH_CLIENT_IP_HEADER`, as Better Auth does. It no longer always uses `x-forwarded-for`. An untrusted peer's configured header is also removed before the handler sees the request.

### Breaking

- `appHost` now types the `SessionPolicy` its `sessions` Layer provides. A host given no `sessions`, including a loopback host or one without a native RPC group, leaves `SessionPolicy` among its Layer's requirements when an application route reads it, for example through `trustedOriginsCors`. Such a host used to typecheck and then fail the request at runtime. To migrate, pass the application's `sessions` Layer to `appHost`, or drop the route's dependency on `SessionPolicy`.
- `browserErrorRoute(trustedProxy?, options?)` is now `browserErrorRoute(options?)`, and `browserTraceRoute()` takes no argument. Both read the host's proxy trust and client-IP header from `HostClientAddress`. When you compose them yourself, provide it with `Layer.succeed(HostClientAddress, { trustedProxy })` instead of passing the proxy.

## 0.51.0 - 2026-12-07

### Added

- `hostAssets` serves the marketing pages that `@shivaedev/build` prerenders into `prerendered/`. Each page other than `/` goes to every visitor as `public, no-cache`. At `/`, a request without cookies gets the marketing home with no session lookup. A request with cookies gets the marketing home when the session policy's provider finds no session, and the app shell when it finds one or the auth owner is unavailable. Both answers at `/` carry `Vary: Cookie`, and the `/prerendered/...` paths answer 404.

## 0.50.1 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.50.0 - 2026-12-07

### Added

- When `appHost` or `workerHost` exports traces to OTLP, the context it is built into carries the exporter's `OtlpExporter.Flusher`, so a test flushes the running host's spans instead of shortening `OTEL_BSP_SCHEDULE_DELAY` or closing the host.

### Changed

- a malformed `OTEL_EXPORTER_OTLP_PROTOCOL` or `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` now fails startup with a config error that names the variable and the accepted protocols, instead of echoing the rejected value.
- spans use the `Server.` prefix. Update dashboards and alerts that match these names:
  - `Platform.hostTransport` → `Server.hostTransport`
  - `Platform.development` → `Server.development`
  - `Platform.setupDatabases` → `Server.setupDatabases`

## 0.49.1 - 2026-12-07

### Changed

- Update `@shivaedev/admin` from 0.30.7 to 0.30.8.
- Update `@shivaedev/http` from 0.11.0 to 0.12.0.
- Update `@shivaedev/identity` from 0.45.2 to 0.45.3.
- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.

## 0.49.0 - 2026-12-07

### Added

- A registration names the services the host's deferred `application` builds in `applicationServices`, with `applicationServices<Services>()` from `@shivaedev/server/applicationServices.ts`, such as `{ module: ConnectedApps, applicationServices: applicationServices<Grants>() } satisfies AppModule` for a service that needs the auth `betterAuthMount` returns, so `appModules` accepts a defined module whose operations yield them. The host's Layer still requires each listed service until the `services` Layer that `application` returns provides it.
- `appModules(modules, { wording })` gives every defined module's boundary the application's own `unavailable` and `message` words, so a retryable failure such as a PostgreSQL serialization failure reaches the client as `ServiceUnavailable` in the application's text.

### Changed

- A host with `browserTraces` but no OTLP endpoint now answers the browser trace route with 204 and drops the export, after the same origin and rate checks, instead of serving no route. A client no longer has to gate its tracer on whether the environment exports.
- the host's refusals outside RPC answer with `application/problem+json` bodies instead of empty or plain-text bodies, keeping their statuses: foreign-origin RPC and auth preflights and RPC socket refusals (403), browser error and trace route refusals (400, 401, 403, 413, 415, 429, 503) and an unavailable `/health` (503, still `Cache-Control: no-store`). Session-provider outages carry no detail.

### Breaking

- `BROWSER_TRACES_PATH` moved from `@shivaedev/server/browserTraceRoute.ts` to `@shivaedev/contract/browserTraces.ts`. Import it from there.
- `PlatformRuntime.runWithServices(services, evaluate)` is replaced by `withCurrentServices(evaluate)`, an Effect that runs the Promise callback with the calling fiber's services instead of taking a `Context` as a parameter. Provide the overrides to the Effect: replace `runtime.runWithServices(Context.make(Greeting, "request"), evaluate)` with `Effect.runPromise(runtime.withCurrentServices(evaluate).pipe(Effect.provideService(Greeting, "request")))`. Promise code that already holds a `Context` runs `Effect.runPromiseWith(services)(runtime.withCurrentServices(evaluate))`. A nested call started through the runtime's `runPromise` now inherits the outer call's services and replaces only its own overrides; before, it replaced the outer overrides wholesale.
- `PlatformRuntime`, `PlatformRuntimeOptions`, `PlatformRuntimeServices` and `PlatformRuntimeBuildError` moved from `@shivaedev/server/platformRuntime.ts` to `@shivaedev/server/adapters/makePlatformRuntime.ts`, beside `makePlatformRuntime`, because the runtime's Promise callback belongs in an adapter. Import them from the new path.
- `localTracing` reads `SecureRandom` from Effect's environment for the id of each recorded run. Compose it with `Layer.provide(SecureRandom.layerWebCrypto)` from `effect/crypto`, or `NodeCrypto.layer`. The development configuration of `otlpTracing` still needs nothing extra.

## 0.48.1 - 2026-12-07

### Changed

- Update `@shivaedev/admin` from 0.30.5 to 0.30.6.
- Update `@shivaedev/contract` from 0.59.3 to 0.59.4.
- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.
- Update `@shivaedev/http` from 0.10.0 to 0.10.1.
- Update `@shivaedev/identity` from 0.45.0 to 0.45.1.

## 0.48.0 - 2026-12-07

### Added

- `appHost({ browserTraces: true })` mounts `POST /_platform/otlp/v1/traces`, which decodes a browser's OTLP JSON trace export, masks it with the host's `RedactionPolicy` and forwards it through Effect's `OtlpProxy` with the server's collector endpoint and headers. Protobuf exports are refused with 415 and bodies over 512 KiB with 413.

### Breaking

- The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`.

## 0.47.4 - 2026-12-06

### Fixed

- A failed OTLP export still logs one redacted warning on Effect 4.2, whose exporter now adds its own warning with the unredacted cause.

## 0.47.3 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.30.2 to 0.30.3.
- Update `@shivaedev/contract` from 0.59.1 to 0.59.2.
- Update `@shivaedev/identity` from 0.44.3 to 0.44.4.

## 0.47.2 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.30.1 to 0.30.2.

## 0.47.1 - 2026-11-22

### Fixed

- A development trace write that finds the store held by another writer, such as an application's other process or a SQLite viewer with an open transaction, no longer fails the host's shutdown with `database is locked`. The recorder waits for the store on its maintenance clock for a little over a second, then drops that batch and logs one warning naming the file and the number of spans dropped; later drops stay quiet until a write succeeds. Any other write failure still fails shutdown as before.
- A development trace recorder that cannot open its store because another writer holds it fails start-up, as before, with an error that names the store's file and says another writer holds it.
- When a recorder deletes old runs with `PLATFORM_TRACE_INDEXED_ATTRIBUTES` set, it finds each deleted span's indexed attributes through an index instead of scanning every stored attribute.

## 0.47.0 - 2026-11-22

### Added

- `appDatabase`, and so `appHost` and `workerHost`, provides `WorkerRelease` whenever `migrations.release` is given, in every migration mode instead of only in `"wait"`. A web process that runs its jobs Layer in `appHost`'s `services` and passes its release pauses those workers once another process records a newer release, while its HTTP keeps answering, and its readiness line comes from the jobs Layer inside the host's redaction and export.

### Breaking

- `Worker ready to take jobs` now means "this process fetches jobs", not "this process has started". `workerHost` no longer writes it; its jobs Layers do, once their workers fetch. A `workerHost` user sees three differences: with a release, the line comes when the workers first take the release, after the old release's workers have drained, instead of when the host finishes building; a worker host with no queue workers logs no line; and a process whose jobs Layers use two separate clients logs two lines. A deployment check or test kit that waits for the line to learn that a worker process started waits for that drain, or forever when its release never takes the database. To migrate, give the worker process a start signal of its own and wait on that for "started", as the starter's deployment kit now does: `src/test-support/deployApplication.ts` writes `started` to file descriptor 3 once the worker Layer is built, `src/test-support/deployChild.ts` resolves `ready` from it and `takingJobs` from the line, and `src/test-support/deploymentProcesses.ts` waits on `takingJobs` only where a story is about readiness. A generated application takes these files with `create-app update`.

## 0.46.5 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.29.10 to 0.29.11.

## 0.46.4 - 2026-11-21

### Changed

- `appHost` masks the names of fields that an exported Schema class marks sensitive in every RPC whose success carries the class, its module's `$changes` included, in the RPC's logs, logged defects, failure frames sent to the client and exported traces, as it masks a repository model's names. See the `@shivaedev/errors` entry for the rejection fields this masks and how to migrate.

## 0.46.3 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.8 to 0.29.9.

## 0.46.2 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.7 to 0.29.8.
- Update `@shivaedev/contract` from 0.58.0 to 0.59.0.
- Update `@shivaedev/identity` from 0.44.0 to 0.44.1.

## 0.46.1 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.6 to 0.29.7.
- Update `@shivaedev/identity` from 0.43.0 to 0.44.0.

## 0.46.0 - 2026-11-21

### Added

- `AppModule` takes a third form for a registration that serves no RPCs, with no `group`, `handlers` or `module`. It carries any of `admin`, `ports`, `queues`, `workers`, `migrations`, `requestServices` and `services` and an optional `name`, so a registration with only admin pages, queues or workers writes `{ admin } satisfies AppModule` instead of `group: RpcGroup.make(), handlers: Layer.empty, name: "…"`.
- `services` is optional in every form of `AppModule`, and a registration without it composes as `Layer.empty`. `appModules` still refuses a defined module whose operations yield a service no registration provides.

### Breaking

- `DuplicateModuleQueue`'s `firstModule` and `secondModule` are `undefined` for a registration without a name, and the new `firstAdminPage` and `secondAdminPage` hold such a registration's first admin page id; they stay `undefined` for a named registration. Its message names that registration by the page, or says it has no name and to give it one. Code that reads `firstModule` or `secondModule` as a `string` handles `undefined`, or reads the message.

## 0.45.0 - 2026-11-21

### Fixed

- In the deferred `application` form, the names an application lists in `config.sensitiveKeys` are masked from the first line the `application` Effect logs, and in the host's preflight logs, so a service that logs such a value while it is built no longer writes it in clear.

### Breaking

- In the deferred `application` form, move `sensitiveKeys` from the `config` the `application` Effect returns to `appHost`'s own `config`, beside `databaseUrl`: `appHost({ config: { databaseUrl, sensitiveKeys: ["customerReference"] }, application })`. The options the Effect returns no longer accept `config.sensitiveKeys`.
- Code that composes the host below `appHost` passes the configured names to `deferredHost` as a third argument, `deferredHost(application, database, { config: { sensitiveKeys } })`. The policy `hostSensitiveKeys` returns replaces `configure` with `serve`, which takes only the RPC group: the configured names stay those `hostSensitiveKeys` received.

## 0.44.2 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.3 to 0.29.4.
- Update `@shivaedev/identity` from 0.41.0 to 0.42.0.

## 0.44.1 - 2026-11-21

### Changed

- In the deferred `application` form, the spans of the database and of the `application` Effect, such as migrations, pool start-up and fibers they fork, are now exported through the host's OTLP pipeline, or recorded in the local trace store, as a host built from modules already did, so operators see spans they did not see before.

### Fixed

- A host with a deferred `application` Effect runs that Effect and its database inside the host's redaction policy. Logs written while it runs, by a fiber it forks or through a context a service captured there are now masked with the built-in credential-shaped name rules and the fields that the models of its repositories mark sensitive, as a served operation's logs are. Before, those lines went to the installed loggers in clear.

## 0.44.0 - 2026-11-21

### Fixed

- A host built with a deferred `application` Effect that builds its services itself with `Layer.build`, as the starter and every generated app do, now collects the models of those repositories: an operation it serves finds their owned models through `(yield* RepositoryModels).owned`, so identity's account export, erase and coverage check see them, and the fields those models mark sensitive or server-only are now masked in the host's logs, including logged defects, and its exported traces. From server 0.36.0 until this release, such a host left those fields unmasked, so logs and traces it wrote in that time hold their values in clear.
- CORS on the auth routes allows the `x-platform-account-timezone` and `x-platform-account-locale` headers next to `Authorization` and `Content-Type`, so a bundled native shell with the preferences plugin installed passes the preflight and signs in; a declared sibling browser origin's preflight allows them too. The RPC path still allows only `Authorization` and `Content-Type`.

### Breaking

- Code that composes the host below `appHost` must provide the host's model collector: `hostSensitiveKeys`, `redactedHost`, `appHostHttp`, `migratedHost` and `deferredHost` now require `HostModels` from `@shivaedev/server/HostModels.ts`. Provide `hostModels()` from the same module once around everything the host builds, including a deferred `application` Effect, for example `host.pipe(Layer.provide(hostModels()))`. `hostPreflight` takes a fifth type parameter for the requirements of its policy Effect, so a call that passes its type arguments explicitly adds that one. `appHost` and `workerHost` provide the collector themselves, so their users change nothing.

## 0.43.0 - 2026-11-21

### Added

- `appHost` and `workerHost` provide `ColumnKey.fromConfig` beside the `effect/crypto` services, so a repository with encrypted fields works under either host once `COLUMN_ENCRYPTION_KEY` is set. A host whose models declare an encrypted field refuses to start with `ColumnKeyError` when the key is missing or malformed; a host without encrypted fields needs no key.
- `appModules` accepts a defined module whose operations yield the host's crypto services, the `effect/crypto` services of `NodeCrypto.layer` (`SecureRandom`, `Digest`, `Mac`, `Kdf`, `Aead`, `Cipher`, `Signature`, `KeyAgreement` and `KeyWrap`) and sql's `ColumnKey`, with no registration providing them. An application deletes a crypto port or Layer it registered only to satisfy the module's service check.

## 0.42.0 - 2026-11-21

### Added

- `appHost` admits the origins in `SessionPolicy.nativeOrigins` through the RPC transport guard, the RPC socket upgrade and the auth routes, so an application no longer lists them for the host.

### Breaking

- `appHost`'s `nativeOrigins` option is removed; the host reads the list from `SessionPolicy.nativeOrigins`. Move the list to where the policy is made: with Better Auth, into `defineAuth({ nativeOrigins })` and spread `mounted.sessions` into the policy; for a local-owner host, into `localOwner({ nativeOrigins })` and use its `sessions`; for a hand-built `SessionPolicy`, set `nativeOrigins: yield* Schema.decodeUnknownEffect(NativeOrigins)(origins)` with `NativeOrigins` from `@shivaedev/identity/server/NativeOrigins.ts`. A host with `policy: "loopback"` has no session policy and admits no native origin.
- The transport value that `hostRpcRoutes` takes (the `hostTransport` result) no longer has `nativeOrigins`, and `socketRpc(handler, policy, trustedProxy)` lost its origin list parameter. Callers drop them.
- `NativeOrigins` from `@shivaedev/server/nativeClientOrigins.ts` moved to `@shivaedev/identity/server/NativeOrigins.ts`, and `nativeClientOrigins(trustedProxy, route, rpcPath?)` takes `"auth"` or `"rpc"` instead of an origin list and a mode.

## 0.41.2 - 2026-11-21

### Changed

- an `admin` field on an application module is the result of `registerAdmin` or `mergeAdminRegistrations`, which carries the `group` the host serves.

## 0.41.1 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.28.2 to 0.28.3.
- Update `@shivaedev/contract` from 0.55.0 to 0.56.0.
- Update `@shivaedev/identity` from 0.38.1 to 0.38.2.

## 0.41.0 - 2026-11-21

### Added

- when the host closes an RPC socket because a message exceeds `maxBodySize` or `MAX_BODY_SIZE`, it logs one warning with the limit, the message size and the RPC path, annotated as `rpc.maxBodySize`, `rpc.messageSize` and `url.path`, and none of the message's content. The size is `unknown` when the Node listener's WebSocket server refuses the message before the host reads it.

## 0.40.0 - 2026-11-21

### Added

- `servedGroup(group, websocket)` from `@shivaedev/server/servedGroup.ts` and `servedHandlers(group, handlers, buildVersion?)` from `@shivaedev/server/servedHandlers.ts` are the composition `appHost` serves its RPC group with: the read policy guard, which refuses `$changes` over HTTP, the command guard, the change stream, the host version and live sync. A native RPC host uses them to serve as `appHost` does.

## 0.39.0 - 2026-11-21

### Added

- `appHost` and `workerHost` collect the owned models their repositories report, so an operation they serve reads them through `(yield* RepositoryModels).owned`.

### Breaking

- import from `@shivaedev/server/boundedOtlpResponse.ts` instead of `@shivaedev/server/adapters/boundedOtlpResponse.ts`, which moved out of `adapters/`.
- import from `@shivaedev/server/hostHttpServices.ts` instead of `@shivaedev/server/adapters/hostHttpServices.ts`, which moved out of `adapters/`.
- import from `@shivaedev/server/migrationsIn.ts` instead of `@shivaedev/server/adapters/migrationsIn.ts`, which moved out of `adapters/`.
- import from `@shivaedev/server/platformRuntime.ts` instead of `@shivaedev/server/adapters/platformRuntime.ts`, which moved out of `adapters/`.
- import from `@shivaedev/server/subscriptionSignal.ts` instead of `@shivaedev/server/adapters/subscriptionSignal.ts`, which moved out of `adapters/`.
- import `development` and `runDevelopment` from `@shivaedev/server/adapters/development.ts` instead of `@shivaedev/server/development.ts`; it starts processes with the host's Node binary and runs `runMain` inside an exported function, so it moved into `adapters/`.

## 0.38.3 - 2026-11-20

### Changed

- `migrationsIn` fails with that message when the directory it is given has no `migrations` folder.

## 0.38.2 - 2026-11-20

### Changed

- Update `@shivaedev/admin` from 0.27.1 to 0.27.2.
- Update `@shivaedev/contract` from 0.51.0 to 0.52.0.
- Update `@shivaedev/identity` from 0.34.2 to 0.35.0.

## 0.38.1 - 2026-11-20

### Changed

- Update `@shivaedev/admin` from 0.27.0 to 0.27.1.
- Update `@shivaedev/contract` from 0.50.0 to 0.51.0.
- Update `@shivaedev/identity` from 0.34.1 to 0.34.2.

## 0.38.0 - 2026-11-20

### Changed

- `migrationsIn(directory)` finds the `migrations` folder in `directory` through `migrationsFromDirectory` from `@shivaedev/sql/migrationsFromDirectory.ts`, so a module registration and a runner outside the host share one discovery path and one folder convention.

### Breaking

- `appModules` refuses, at compile time, a registration list in which a defined module's operation yields a service that no registration's `services`, `ports` or `requestServices` provide and the host does not provide. The message names the problem as `OperationServicesNotProvided<"<module>", "<operation>", <Service>>` from `@shivaedev/server/providedModules.ts`. A service an application used to provide around the host, or only through `replacements`, moves into a registration's `services` or `ports`.

## 0.37.0 - 2026-11-20

### Added

- `migrationsIn(directory)` from `@shivaedev/server/adapters/migrationsIn.ts` returns an `AppModule` `migrations` value whose loader reads the `migrations` folder in `directory` with `MigratorFileSystem.fromFileSystem` under `NodeServices.layer`, so a registration writes `migrations: migrationsIn(import.meta.dirname)`. It needs the optional peer `@effect/platform-node`.
- `AppModule.migrations` is optional. A module without migrations leaves it out, and `appModules` combines the loaders and schema components of the modules that declare them.
- `workerHost` masks its logs, the causes its installed error reporters receive and its exported spans with the application host's policy: the built-in credential-shaped name rules, `config.sensitiveKeys`, and the names of fields that the models of the repositories it builds mark sensitive (`sensitive: true` or a Redacted schema). Its `config` takes `sensitiveKeys` beside the database settings, typed as the new `WorkerHostConfig`. A worker serves no RPC group, so no RPC schema adds names.
- `workerHost` logs `Worker ready to take jobs` once its workers are registered, inside its redaction and trace export.

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- closing `appDatabase`, and interrupting a host that waits for migrations, end the pool's connections without waiting for PostgreSQL's disconnect acknowledgements.
- `appModules` names a defined module by its own name in `DuplicateModuleQueue`.

### Breaking

- A registration with `module:` no longer accepts `name`: the module already carries its name, and a second one could disagree with it. Delete the `name` line from each `module:` registration. A `group` plus `handlers` registration still requires `name`.
- `workerHost` exports traces through `otlpTracing` itself, as `appHost` does, so the export masks the worker's whole policy, and its Layer's error type now includes `SensitiveFieldConflict` and `InvalidRedactionMask`. Remove `Layer.provide(otlpTracing)` from around `workerHost`; keeping it builds a second exporter and diagnostics pipeline around the worker. Remove an application's own readiness log around `workerHost` too, such as `Layer.tap(() => Effect.logInfo("Worker ready to take jobs"))`: the host now writes it, and an effect composed around the host's Layer runs outside its redaction and exporter.

## 0.36.0 - 2026-11-19

### Added

- `appHost` masks the names of fields that a repository model marks sensitive (`sensitive: true` or a Redacted schema), and their encoded names, in every RPC's logs, error reports, failure frames and exported traces, as it masks `config.sensitiveKeys`. The policy is complete before the host serves its first request, so mark a sensitive value once, on the server's model.

## 0.35.1 - 2026-11-18

### Changed

- Update `@shivaedev/admin` from 0.26.1 to 0.26.2.
- Update `@shivaedev/contract` from 0.46.0 to 0.47.0.
- Update `@shivaedev/identity` from 0.32.2 to 0.32.3.

## 0.35.0 - 2026-11-18

### Added

- Hosts send a command's sync token once its handler has finished, hand the tokens they receive to the live streams of the client each one names, and serve the `platform.liveSync.request` command.

### Fixed

- The development trace store that a working directory without `node_modules` gets in the system's temporary directory is now in a folder only its user can reach. The folder is `shivaedev-server-<user id>-<hash of the working directory>`, created with owner-only permissions, so its path changes once from the earlier `shivaedev-server-<hash>` and then stays the same across restarts. When that name is held by a link, by another user's folder or by a folder open to others, the host records in a newly made private folder and the startup log line names it. Before, another user of a shared temporary directory could make the folder or a link first and read or redirect the traces.

## 0.34.2 - 2026-11-18

### Changed

- In development without an OTLP endpoint, `appHost`, `otlpTracing` and `localTracing()` record traces to `node_modules/.cache/@shivaedev/server/traces.db` in the working directory instead of `.platform/traces.db`, so an application that never added `.platform/` to its ignore file can no longer commit the store. A working directory without a `node_modules` folder records to a folder of the system's temporary directory and logs the file's path at startup. `PLATFORM_TRACE_STORE` and `localTracing({ path })` still choose another file. Delete an existing `.platform/` folder, with `git rm -r --cached .platform` first if it was committed; its ignore entry is no longer needed.

## 0.34.1 - 2026-11-11

### Changed

- Update `@shivaedev/admin` from 0.24.3 to 0.25.0.
- Update `@shivaedev/identity` from 0.31.2 to 0.32.0.

## 0.34.0 - 2026-11-11

### Added

- An `AppModule` registration can name a module built with `defineModule` as `module: Notes` instead of `group` plus `handlers`; `appModules` builds its group and its handlers with `moduleHandlers`, and both forms can sit in one application. The `group` plus `handlers` form is being retired.
- The host refuses to start with `HandWrittenModuleHandlers` when a query of a defined module is served by anything but its generated handler, naming the module and each affected query, and `AppModule` refuses a defined module as `group` at compile time.

### Fixed

- Nothing a query's read policy records during a live rerun counts, for queries served by hand-written handlers too.

### Breaking

- `appModules` refuses at compile time a registration whose type lost a defined module's `requires`: one annotated `: AppModule`, returned by a helper typed `AppModule`, or whose `module` is typed `RegisteredModule`. Such a registration used to compile with generated handlers that required nothing, so a missing module service failed only when an operation ran. A `group` plus `handlers` registration annotated `: AppModule` is refused too, because its type is the same. To migrate either kind, declare the registration with `satisfies AppModule` instead of the annotation, or write the object literal directly in the list passed to `appModules`; a helper returns its inferred type instead of `AppModule`.

## 0.33.4 - 2026-11-10

### Changed

- Update `@shivaedev/admin` from 0.24.1 to 0.24.2.
- Update `@shivaedev/contract` from 0.43.4 to 0.43.5.
- Update `@shivaedev/identity` from 0.31.0 to 0.31.1.

## 0.33.3 - 2026-11-08

### Changed

- Update `@shivaedev/admin` from 0.24.0 to 0.24.1.
- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.
- Update `@shivaedev/identity` from 0.30.6 to 0.31.0.

## 0.33.2 - 2026-11-08

### Fixed

- Long `TestClock` steps in stories no longer wake the browser-error rate limiter's cleanup every simulated minute.

## 0.33.1 - 2026-11-08

### Changed

- Update `@shivaedev/admin` from 0.23.6 to 0.23.7.

## 0.33.0 - 2026-11-07

### Breaking

- `redactingRpcSerialization` now reads `RpcSerialization` from the Effect environment. Replace `redactingRpcSerialization(wire, sensitive)` with `yield* redactingRpcSerialization(sensitive)` inside an Effect that provides `RpcSerialization`.
- Import `PlatformRuntime` and `PlatformRuntimeOptions` from `@shivaedev/server/adapters/platformRuntime.ts` instead of `@shivaedev/server/runtime/types.ts`.

## 0.32.4 - 2026-11-07

### Fixed

- Apply declared `postgresSettings` only on Railway deployments. From server 0.30 through this fix, startup applied settings everywhere, including stories and local development against shared PostgreSQL.

## 0.32.3 - 2026-11-07

### Changed

- Update `@shivaedev/admin` from 0.23.3 to 0.23.4.
- Update `@shivaedev/contract` from 0.43.1 to 0.43.2.
- Update `@shivaedev/identity` from 0.30.2 to 0.30.3.
- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.

## 0.32.2 - 2026-11-07

### Fixed

- Answer HTTP RPC requests whose last NDJSON frame has no trailing newline, including the final call in a batch. Malformed frames still return an RPC defect.

## 0.32.1 - 2026-11-07

### Changed

- Update `@shivaedev/admin` from 0.23.2 to 0.23.3.
- Update `@shivaedev/changes` from 0.11.0 to 0.11.1.
- Update `@shivaedev/contract` from 0.43.0 to 0.43.1.
- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/http` from 0.8.0 to 0.8.1.
- Update `@shivaedev/identity` from 0.30.1 to 0.30.2.
- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.

## 0.32.0 - 2026-11-07

### Added

- Log application HTTP routes by default through Effect's logger with method, route template, response status, duration in milliseconds and a generated request ID. Request credentials, URL values and bodies are omitted.

## 0.31.2 - 2026-11-07

### Fixed

- Rebuild live query request services with the freshly reloaded session user, so role changes reach read policies and query handlers on rerun.

## 0.31.1 - 2026-11-07

### Fixed

- Keep shared and separate LISTEN connections open past the database pool's TTL without resynchronizing live subscribers on a timer.

## 0.31.0 - 2026-11-06

### Added

- Answer RPC and mounted auth CORS preflights and responses with the exact declared sibling Origin and credentials enabled, retaining native bearer behavior and existing session cookie attributes.

### Breaking

- Every hosted live query reloads its subscriber's session, checks its read policy and reruns its handler on matching changes or server reconciliation. Drop the query's `live` option; application handlers and results stay the same.

## 0.30.0 - 2026-11-06

### Breaking

- Declare `postgresSettings` explicitly when building `appDatabase`, a database-backed `appHost`, or `workerHost`; use `{}` to request no server changes. Startup applies differing PostgreSQL server settings outside migrations and warns about refused values and pending restarts. Drop calls and imports of the removed `trimPostgresPageCache`; page-cache trimming belongs in the PostgreSQL service start command.

## 0.29.1 - 2026-11-06

### Changed

- Update `@shivaedev/admin` from 0.22.0 to 0.22.1.
- Update `@shivaedev/contract` from 0.41.0 to 0.42.0.
- Update `@shivaedev/identity` from 0.29.0 to 0.29.1.

## 0.29.0 - 2026-11-06

### Changed

- Hosted live subscriptions run all initial queries through the existing authorized runner after registration.

### Breaking

- Native hosts building `hostChanges(group)` now provide the group's ordinary RPC handler services with `Layer.provideMerge(handlers)`. `appHost` supplies them automatically.

## 0.28.0 - 2026-11-05

### Added

- Register native Layers in `requestServices` on `AppModule` or `appHost` to build services once per RPC call after identity middleware. Request services reuse global services and keep cached values within the call, including on persistent WebSocket connections.

### Breaking

- `appModules` rejects global service Layers that require request identity or services registered in `requestServices`. Move those Layers from `services` into `requestServices`, leave their global dependencies in `services`, and declare the contract's identity or subject middleware. Handlers yield the registered service without providing its Layer per call.

## 0.27.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. The host provides every `effect/crypto` service of `NodeCrypto.layer`, such as `SecureRandom` and `Digest`, instead of `Crypto`. Read invite codes and tokens through `SecureRandom`.

## 0.26.1 - 2026-11-05

### Changed

- Update `@shivaedev/admin` from 0.20.4 to 0.20.5.
- Update `@shivaedev/contract` from 0.37.0 to 0.38.0.
- Update `@shivaedev/identity` from 0.26.2 to 0.26.3.

## 0.26.0 - 2026-11-05

### Breaking

- `testing/*` helpers move under `@shivaedev/test-kits/host/`, dropping the host prefix from filenames: use `process.ts`, `processChild.ts`, `processReadouts.ts`, `processProtocol.ts`, `ProcessError.ts` and `time.ts`. Change imports to those paths; server no longer declares test-sql as a peer.

## 0.25.0 - 2026-11-04

### Fixed

- Import and start HTTP-only or native RPC application hosts without installing `@effect/sql-pg`.

### Breaking

- Import database-backed `appHost` and `AppDatabaseOptions` from `@shivaedev/server/appDatabase.ts`. Import `AppHostOptions` and `AppLocalHostOptions` from `@shivaedev/server/AppHostInput.ts`. Keep the existing migration and deferred application options. Hosts without database wiring continue to import `appHost` and `AppHttpHostOptions` from `@shivaedev/server/appHost.ts` and need only `@effect/platform-node` alongside Effect.
- Import `migratedHost` and `deferredHost` from `@shivaedev/server/appDatabaseHttp.ts` when composing the host at that level.
- Import `HostPreflight` from `@shivaedev/server/hostPreflight.ts` when annotating preflight options.

## 0.24.2 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.24.1 - 2026-11-04

### Changed

- Update `@shivaedev/admin` from 0.20.0 to 0.20.1.
- Update `@shivaedev/identity` from 0.24.0 to 0.25.0.
- Update `@shivaedev/local-postgres` from 0.13.0 to 0.14.0.
- Update `@shivaedev/sql` from 0.37.0 to 0.38.0.
- Update `@shivaedev/test-sql` from 0.20.0 to 0.21.0.

## 0.24.0 - 2026-11-04

### Added

- Announce the host's configured build version over native live RPC so loaded tabs detect a deploy without polling health.
- Record development spans and correlated logs in a local SQLite store without an OpenTelemetry collector, using the host redaction policy. Configure indexed attributes and compose `localTracing` directly with scoped flushing and run retention.

### Changed

- Start development server and worker processes with `NODE_ENV=development`. Hosts without an OTLP endpoint record locally in this mode.

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.23.0 - 2026-11-04

### Added

- Allow `appHost` to omit both the native RPC `group` and `handlers` while serving an existing HTTP API through `routes`, as a migration step towards native RPC. Host services, migrations, body-limit configuration, proxy trust, health and tracing retain their existing behavior; the existing API owns authentication and CORS. No native RPC endpoint or RPC preflight policy is installed without a group.
- `appHost` accepts `config.socketPath` for Unix HTTP and WebSocket RPC, alone or beside an explicit TCP `port`. Socket files are published with mode `0600`, stale sockets are reclaimed at startup, and shutdown removes the socket.

### Breaking

- Host option types include the HTTP-only shape. Consumers that inspect native RPC options must narrow with `options.group !== undefined` before reading the group or handlers. Existing native `appHost` calls retain their options.

## 0.22.0 - 2026-11-04

### Added

- Session hosts resolve and authorize declared subjects before handlers run. Self commands take no account id; delegated requests select an account with the `x-platform-subject` transport header and receive the contract's typed refusal when unauthorized.
- Host process test fixtures can load a replacement before stopping the current host, using `beforeStart` with the child's `awaitHostStart` handshake.

### Breaking

- `appHost` startup failures carry every conflicting field in `SensitiveFieldConflict.conflicts`. Iterate over these entries instead of reading the top-level `field`, `publicSchema` and `sensitiveSchema`; the message lists all entries.

## 0.21.0 - 2026-11-03

### Added

- The `hostTime` testing layer advances worker lease time and waits for heartbeat and release checks.

### Fixed

- Worker-release heartbeat and polling timers use the live lifecycle clock by default, so passing an application day does not replay every heartbeat.

### Breaking

- Stories that drive worker-release polling through their application TestClock must now pass that clock as `config.clock` to `appDatabase`, `appHost` or `workerHost`. Use the `hostTime` testing layer and its `timePasses` verb to advance lease timestamps and await release checks.

## 0.20.2 - 2026-11-03

### Changed

- Update `@shivaedev/admin` from 0.19.1 to 0.19.2.
- Update `@shivaedev/identity` from 0.21.0 to 0.22.0.
- Update `@shivaedev/local-postgres` from 0.11.0 to 0.12.0.

## 0.20.1 - 2026-11-03

### Changed

- Update `@shivaedev/admin` from 0.19.0 to 0.19.1.
- Update `@shivaedev/contract` from 0.32.0 to 0.33.0.
- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.
- Update `@shivaedev/identity` from 0.20.0 to 0.21.0.
- Update `@shivaedev/sql` from 0.34.0 to 0.35.0.
- Update `@shivaedev/test-sql` from 0.17.0 to 0.18.0.

## 0.20.0 - 2026-11-03

### Added

- Compose command publication through the changes publication port, preserving post-commit retries, deduplication and recovery across required, optional and custom authentication.
- Read a child host's active work, completed finalizers and shutdown duration through the process kit, including after a reported shutdown. Instrument child Effects with `hostProcessReadouts`.
- Launch a host with a proxied `databaseUrl` and cut its idle PostgreSQL connections with `disconnectIdlePostgres` to exercise recovery.
- Modules carry their queue declarations and worker Layers. `workerHost` runs workers with the same composed services and ports used by `appHost` after database preparation.
- Provide `sendHostReady` in the server's host-process testing adapter to report the current process ID and listening URL over IPC.

### Changed

- Database setup shares local-postgres's Docker settings reader.

### Fixed

- Apply the host's `maxBodySize` and `MAX_BODY_SIZE` limit to WebSocket RPC messages, including binary and fragmented messages. Oversized messages close the connection with WebSocket code 1009, surfaced as Effect's typed `SocketError` with a `SocketCloseError` reason.
- Hash the server's default PostgreSQL changes channel through Effect Crypto while retaining its channel name and explicit channel override.
- Hosted live queries receive writes to newly discovered relations and stop refreshing for relations they no longer read, for both invalidation hints and pushed results.
- Redact preflight log messages, failure causes and annotations before host startup. Preserve typed preflight failures and ordinary startup logs. Direct hosts also apply schema-sensitive fields and configured sensitive keys; deferred hosts use the default redaction policy before their application is constructed.
- Hosts using the pg-boss schema component wait for missing deferral artifacts to be installed before starting the application, and check mode names those artifacts.
- Masked failures retain scalar, array and object wire shapes so native RPC clients decode the declared failure without a schema error.
- The application host uses the contract's attached guard and retains its HTTP refusal of WebSocket-only subscriptions.
- Query reruns retain their native RPC handler service requirements and declared failures through read authorization and live subscriptions.
- Authenticated hosts subscribe to plain repository keys and publish unscoped command dependencies.
- The application host installs the contract guard, avoiding duplicate policy evaluations after session resolution for required and optional authentication.
- Build hosted changes handlers through the contract Layer and validate pushed results as decoded values, including transformed schemas such as bigint.

### Breaking

- App-host rerun-and-compare subscriptions emit `Unchanged` updates for equal results. Upgrade raw `$changes` consumers to handle this update and deploy compatible clients and servers together.
- Direct users of `appDatabase` must provide `Crypto.Crypto` for the default changes channel, for example with `Layer.provide(NodeCrypto.layer)` from `@effect/platform-node/NodeCrypto`. `appHost` and `workerHost` already supply it.
- `redactingRpcSerialization` now takes the validated policy returned by `yield* schemaSensitiveKeys(group, extraKeys)` as its second argument. Replace the separate key predicate and masking callbacks with that policy.
- Modules now require a `name`, and `appModules` returns an Effect. Add a name to each module and use `yield* appModules(...)` inside an Effect before passing its result to either host. Duplicate queue names fail composition with `DuplicateModuleQueue`, identifying the queue and both owners.
- in `boundedRpcRequest.ts`, replace `boundedRpcRequest(request)` with `yield* boundedRpcRequest()` inside an Effect. Provide the native request through `HttpServerRequest.HttpServerRequest`; the returned request keeps its cached text and array-buffer reads.
- Move Node bridges under adapters. Replace imports from `@shivaedev/server/runtime/makePlatform.ts`, `@shivaedev/server/node-http/subscriptionSignal.ts` and `@shivaedev/server/nodeHttpServer.ts` with `@shivaedev/server/adapters/makePlatformRuntime.ts`, `@shivaedev/server/adapters/subscriptionSignal.ts` and `@shivaedev/server/adapters/nodeHttpServer.ts` respectively. Runtime types remain in `@shivaedev/server/runtime/types.ts`.
- `rerunQuery` exposes the queried group's handler services and read-policy services in its Effect requirements. Provide the application handler layer and the read-policy services before running a rerun.
- Replace the `HostedReadPolicy` type from `@shivaedev/server/hostRpc.ts` with `ReadPolicyGuard` from `@shivaedev/contract/ReadPolicyGuard.ts`. Custom hosts install `readPolicyGuardLayer()` and serve the group returned by `yield* guardReads(group)`, which places the guard inside identity middleware. Pass `{ websocket: true }` to the Layer constructor for WebSocket hosts; its default refuses `$changes` over HTTP.

## 0.19.0 - 2026-11-02

### Added

- Compose feature modules with `AppModule` and `appModules`, combining native RPC groups, handlers, migrations, services and admin registrations for `appHost`. Supply default ports separately so replacement Layers reach module services before they bind dependencies.
- The module entry point uses `@shivaedev/admin` as an optional peer; install it when composing modules.
- A scoped child-process host testing kit with IPC readiness and signal acknowledgements, health answers and response-header readouts.

### Fixed

- Session-backed application hosts evaluate each live hint's read policy and pushed query against the current session, including changed roles and grants. Signing out, revocation and expiry still end subscriptions with `Unauthorized`.

## 0.18.0 - 2026-11-02

### Added

- Add `redactBrowserText` to mask quoted browser literals, including escaped quotes and multiline content, while preserving diagnostic shape and the existing server text policy.
- Add opt-in `browserErrors` settings for an Error log per report, signed-in `user.id` attribution and session enforcement. The starter enables all three.

### Fixed

- Mask browser report messages and stacks before they reach diagnostic sinks and record reports at Error severity.
- Install PostgreSQL change hooks before preparing hosted migrations so committed repository writes refresh subscribers in other processes exactly once.
- Limit OTLP collector response bodies to 64 KiB, cancelling oversized responses with a typed HTTP decode error while preserving bounded, redacted failure diagnostics.
- Fail host startup with a typed configuration error for malformed or non-HTTP(S) OTLP endpoints instead of disabling export or falling back from an invalid traces endpoint.
- Fail the scope coordinating a worker release with the original cause when heartbeat or ownership polling retries are exhausted, and stop registered jobs workers before removing the release lease. Application-host workers can no longer keep fetching after their release coordinator fails.

## 0.17.0 - 2026-11-01

### Added

- Apply an opt-in low-memory PostgreSQL preset with an explicit per-app point-in-time recovery choice.
- Trim PostgreSQL's clean filesystem cache without privileges through the server's Effect process boundary.

### Changed

- Identity operation spans use the `Identity` prefix, including `Identity.resolveSession` and `Identity.betterAuthSession`. Adjust trace queries that used `Platform` or `PlatformRpc` names.

### Fixed

- Quality reports HTTP error branches written with `HttpStatus.fromLiteral` outside configured HTTP edges, including comparisons, switch cases and status-list membership.
- GitHub App requests and artifact storage downloads use the shared HTTP status filter while retaining their GitHub error tags and reasons.
- Server OTLP exports use the shared HTTP status filter to reset warning suppression after success and report redacted collector failures.

### Breaking

- Identity reads `SessionPolicy` from the Effect environment. Import the service from `@shivaedev/identity/server/SessionPolicy.ts` and construct one `Layer.succeed(SessionPolicy, { origin, provider, roles, streamRevalidationInterval })`, omitting optional fields as needed. Replace `SessionPolicy<TSession>` annotations with `SessionPolicy["Service"]`; provider-specific types remain on `SessionProvider<TSession>`. Remove policy arguments from session middleware constructors, `resolveSession`, `withSessionUser`, `permissionLayer`, `permissionRoute`, session lookup, rechecks and stream revalidation; provide the policy Layer to the composed readers. Profiles and provider accounts are decoded at their middleware boundaries from the shared provider.
- Server's `appHost` `sessions` option accepts that Layer and supplies it to middleware, application routes, sockets and change subscriptions. Wrap the previous policy object in `Layer.succeed(SessionPolicy, policy)`. Remove the session-shape generic from host option and factory types, and remove the policy argument from `hostChanges` and `bearerSocketRpc`.
- Admin uses identity's `SessionPolicy` directly. Replace `AdminSessions` imports and Layers with the identity service, and provide the policy once through the host instead of separately to admin handlers and documents.
- MCP's `mcpRoutes` reads `SessionPolicy` from the environment. Remove its `sessions` option and the session-shape generic from `McpOptions`; `betterAuthMcp` now returns `sessions` as a policy Layer, which can be passed to the host or supplied to MCP routes with `HttpRouter.provideRequest(oauth.sessions)` when the host also serves cookie-authenticated RPC.

## 0.16.1 - 2026-11-01

### Changed

- Update `@shivaedev/contract` from 0.30.0 to 0.30.1.
- Update `@shivaedev/errors` from 0.4.0 to 0.4.1.
- Update `@shivaedev/identity` from 0.15.0 to 0.16.0.

## 0.16.0 - 2026-11-01

### Added

- Export Effect logs as trace events and ErrorReporter reports as error spans through the redacting Railway OTLP pipeline in appHost and worker Layers.
- Mount a same-origin browser error reporting route in appHost, with server redaction, bounded reports and per-client rate limiting.
- Generated starters enable Railway manual tracing for web and worker services and mount browser reporting by default.
- Add useBrowserErrors to forward uncaught browser errors and unhandled rejections to the host, removing listeners on unmount.

### Fixed

- Mask complete RPC payload annotations before exporting logs and error reports, keeping sensitive error values out of Railway diagnostics even when the request uses public field names.

## 0.15.0 - 2026-10-31

### Added

- Accept `config.clock` on `appDatabase` and `appHost` for stories that explicitly exercise database lifecycle timers with their test clock. Application handlers and jobs keep their application clock.

### Fixed

- Run application database pool maintenance and change-listener heartbeats, deadlines and renewal on the live clock so a running host can advance its story clock by days while retaining database access, worker writes and change hints.

### Breaking

- Database lifecycle timers use the live clock instead of the caller's clock by default. Stories that advance time to exercise pool expiry, listener renewal or heartbeat deadlines must pass their native `yield* Clock.Clock` as `config.clock` to `appDatabase` or `appHost`.

## 0.14.0 - 2026-10-31

### Added

- Configure per-path static cache policy and HTML frame headers through `appHost` assets options.

### Fixed

- Derive encoded sensitive names separately for each RPC schema, keeping private fields in one method from changing public state and native failure decoding in another method.
- Keep the child key names of a fully masked field public elsewhere, including through native `OptionFromNullOr` encoding.

### Breaking

- Default fingerprinted assets to immutable caching, HTML documents and SPA fallbacks to `no-store`, and unversioned files to `no-cache`. HTML defaults to `frame-ancestors 'none'` and `X-Frame-Options: DENY`, including HEAD, partial and conditional responses. Consumers that need their previous caching or embedding behavior must set `assets.cacheControl` to their cache policy and `assets.documentHeaders` to configure or disable framing restrictions. Manually mounted native static layers retain their behavior.
- Refuse RPC registration when a schema-sensitive field name also names a public field within that method's schemas, including nested fields, encoded names and middleware errors. Diagnostics cannot distinguish those plain values. Rename one field or mark both sensitive; fields in separate RPC methods may keep different sensitivity.
- `schemaSensitiveKeys` now returns an Effect. Native consumers must use `yield* schemaSensitiveKeys(group, extraKeys)` to obtain the predicate and handle `SensitiveFieldConflict` from `@shivaedev/errors/schemaFieldScope.ts`. `appHost` and Work Board's `boardLayer` include that failure in their Layer error channels.

## 0.13.0 - 2026-10-31

### Added

- Expose native PostgreSQL `connectionTTL`, `idleTimeout` and `minConnections` through the SQL layer and application host, and `idleTimeoutMillis` and `maxLifetimeSeconds` through the jobs layer.

### Fixed

- Application and jobs pools recycle connections after ten minutes and close idle connections after one minute by default, returning backend memory after heavy queries. Application change listeners renew their reserved connection and resynchronize subscribers across renewal.

## 0.12.0 - 2026-10-31

### Added

- `rpcBoundaryHandlers(group, boundary, handlers)` applies one boundary and unexpected mapping to a native RPC handler map, including Effect and Stream handlers and native RPC wrappers.
- Contract changes streams declare `WebSocketRequired` so HTTP clients can decode the protocol error.

### Fixed

- Hosted `$changes` subscriptions over HTTP fail with a message saying they need the WebSocket protocol.

## 0.11.0 - 2026-10-31

### Added

- Native clients can pass `bearerToken` to `makeClient` to authenticate the shared RPC WebSocket in its first frame, without upgrade headers or credentials in URLs. The server applies its existing session and read policies, closes invalid or expired authentication with code 1008, and closes authenticated bearer sockets when their session is revoked. Native resume reconciles live query values.
- Contract exports the `signedIn` read policy and `validateReadPolicies(group)` for native hosts to validate their RPC group during Layer construction.
- Contract exposes `LiveServer` through `defineService`, with a native `.layer` requiring Reactivity. Its `stream` and `subscribe` methods return Effects containing native Streams, retaining subscription failures and caller requirements.
- `@shivaedev/errors/taxonomy.ts` exports class guards (`isConflict`, `isNotFound` and one `is<Class>` guard for every other taxonomy error). They narrow actual class instances and reject objects with matching tags.

### Changed

- Server and the platform dependency shell no longer declare `pg` as an optional peer; its PostgreSQL integration uses the native pool from sql.

### Fixed

- Admin's built-in Users and Jobs queries and Work Board's daemon diagnostics queries explicitly declare read policies; existing permission and loopback boundaries continue to own access.
- Logs, error reports, RPC failure data and exported spans share errors' database-key and URL policy. Database users and connection strings are masked under their diagnostic keys; URL user information, query values and fragments are masked in structured values and text.

### Breaking

- Replace `authDatabase(url, { max, application_name })` from identity's `server/better-auth/mount.ts` with `yield* betterAuthDatabase()` from `server/better-auth/adapters/database.ts`, inside the application's SQL environment. Pass the result as Better Auth's `database`. Use sql's `postgresLayer` for standalone processes; database-backed `appHost` exposes the client inside its `application` Effect. Move connection settings to `maxConnections` and `applicationName` on that SQL Layer. Auth now shares its connection budget and lifecycle; remove direct `pg` dependencies when no longer used.
- Replace `authTestDatabase(pool)` with `yield* authTestDatabase` in identity test fixtures, provided with the application's `SqlClient`.
- When applying the generated starter update, replace `poolSizes.auth` with the shared `poolSizes.sql` budget. Auth migrations use the application SQL environment; remove custom `AuthMigrationDatabase` providers.
- Every contract query requires a `readPolicy`, including plain RPC reads. Add `readPolicy: signedIn` for any signed-in viewer, an explicit `() => Effect.succeed(true)` for public reads, or an application policy for restricted reads. Plain calls without a policy now fail closed with `MissingReadPolicy` even on native servers that bypass startup validation.
- The application server Layer fails with typed `MissingReadPolicies` before listening when untyped queries omit policies. Handle this boot error if your application narrows startup failures; its `queries` field lists every affected RPC. Query atom error types now follow their native RPC errors without an extra client-side `MissingReadPolicy` branch. Custom `ChangesQueries` annotations must now include their query definitions in `queries` alongside `resolve`.
- Server's `AppChanges` is replaced by `LiveServer` from `@shivaedev/contract/LiveServer.ts`. Replace `AppChanges` imports and requirements with `LiveServer` (use `Context.Service.Identifier<typeof LiveServer>` for its identifier type). PostgreSQL `appHost` and `appDatabase` provide it automatically; HTTP-only apps provide `LiveServer.layer` with Reactivity instead of `Layer.effect(AppChanges, makeLiveServer)`. Call `resync()` instead of reading `resync`, and use `Stream.unwrap` around the Effects returned by `stream` and `subscribe`.
- Server composition helpers (`appHostHttp`, `migratedHost`, `deferredHost`, `hostRpcRoutes` and `hostChanges`) resolve the contract service directly. Remove their live-service tag argument; calls to the former `databaseLayer(options, tag)` become `appDatabase(options)`.
- Work Board's `publishChanges` and Work Fleet's `daemonSnapshots` now require contract's `LiveServer` instead of server's `AppChanges`. Custom compositions must provide `LiveServer.layer` with Reactivity; their standard hosts already do so.
- Import server's `appDatabase` and `DatabaseConfig` directly from `@shivaedev/server/appDatabase.ts`; `appHost.ts` no longer forwards `appDatabase`, and `databaseLayer.ts` is removed.
- Import `schemaSensitiveKeys` from `@shivaedev/errors/schemaSensitiveKeys.ts` instead of server, and `redactRecord` from `@shivaedev/errors/redact.ts` instead of server's `redactingDiagnostics.ts`.
- Import schema sensitivity AST helpers from `@shivaedev/errors/schemaSensitiveAst.ts` instead of `@shivaedev/server/schemaSensitiveAst.ts`.
- Replace server's `redactOtlpUrl` with `redactUrl` from `@shivaedev/errors/sensitive.ts`. Replace server's `redactOtlpText(value, key, sensitive)` with `redactText(value, sensitive, undefined, key)` from `@shivaedev/errors/sensitive.ts`.
- Errors' redaction helpers now apply the same URL and database-key masking previously applied only to exported traces. Consumers should expect `<redacted>` for URL user information, query values and fragments, and for `db.user`, `db.user.name` and `db.connection_string` values.

## 0.10.0 - 2026-10-31

### Fixed

- End open authenticated streams with `AuthUnavailable` when a session revalidation cannot reach the auth provider. Revoked sessions still end with `Unauthorized`, and live-change subscriptions use identity's shared stream revalidation.
- Generated applications provide Node services when running database setup, so setup commands participate in Effect interruption and typed failure handling.

### Breaking

- `@shivaedev/local-postgres`: `assertLocalDatabase`, `sql`, `startPostgres`, `prepareDatabases` and lower-level command helpers return Effects. Yield them in an Effect program and provide `ChildProcessSpawner` for commands, for example with `NodeServices.layer` at a Node entry point. Replace synchronous try/catch with Effect error handling. Command failures use `PostgresCommandError`; local-target and image refusals use `LocalPostgresError`. Construct the Schema tagged errors as `new PostgresVersionMismatch({ expectedVersion: "18.6", observedVersion })` or `new PostgresSettingError({ container: "development-postgres", setting: "max_connections", cause })`. Exhausted readiness checks retain their final failure instead of reporting an unobserved version mismatch.
- `@shivaedev/server`: `setupDatabases()` requires `ChildProcessSpawner` and exposes local PostgreSQL failures in its typed error channel. Provide `NodeServices.layer` at the setup entry point instead of relying on synchronous commands hidden inside the host.

## 0.9.3 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.
- Server RPC failures, request diagnostics and traces use the sensitive keys from their own RPC schemas, so registering another RPC cannot redact their public failure tags or messages.
- Admin Jobs schemas mark job payload and failure-detail containers sensitive without marking generic `_tag` or `message` fields sensitive.
- End hosted live subscriptions with `Unauthorized` when the original session is signed out, revoked or expired, whether detected during a change hint or periodic revalidation. Keep `QueryReadDenied` for a signed-in viewer whose query policy refuses the read.
- Batch shared socket session lookups with an Effect scheduler yield so advancing `TestClock` past `streamRevalidationInterval` completes revalidation without another clock advance.
- Preserve typed session-provider failures during hint-time authorization instead of reporting them as read-policy refusals.

## 0.9.2 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.9.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.9.0 - 2026-10-30

### Added

- Queries can opt into `live: "rerun-and-compare"`. Hosted subscriptions rerun the authorized query as the subscribed viewer, hash its JSON-schema-encoded result with SHA-256, and push a typed `Result` only when it changes. Bound queries consume those results without a client refetch. Other queries keep hint-and-refetch delivery.
- Rerun subscriptions end with `QueryReadDenied` when access is denied. The host registers change listeners before its initial result read, and reconciliation reruns the query through the same read policy.

### Breaking

- `@shivaedev/contract`'s `ChangesClient` transport helper now covers result messages and erases query-specific stream failures. Consumers using that helper to read changes must use their contract's native AtomRpc client type instead; derive message and failure types with `Rpc.SuccessChunk` and `Rpc.ErrorExit` of the contract's `$changes` RPC. Contract-derived bound query types remain specific to their query.

## 0.8.0 - 2026-10-30

### Fixed

- Live reads and change subscriptions preserve policy failures instead of reporting read denial. Generated starter apps report notes database connection failures as `ServiceUnavailable` during the owner's live read.

### Breaking

- Query read policies declare their error and service channels with `QueryReadPolicy<Payload, E, R>`. Declare policy errors in the query's `rejections` and provide policy services when building its handler Layer. Custom subscription adapters call `querySubscription(rpc, references, viewer)` instead of resolving requests themselves. Use the native RPC type when calling `authorizeReads` or `resolveChanges` so their inferred channels include policy requirements and errors. The generated change stream includes the queries' declared rejections and service requirements; consumers handling that stream must handle those errors too.
- Admin pages install their permission's read policy for every query, preserving additional query restrictions. Remove repeated page-grant policies from individual queries and supply the page's permission middleware with the handler Layers.

## 0.7.0 - 2026-10-30

### Added

- Identity exposes a socket-scoped session coordinator for hosts to share session rechecks within a batch and drive stream revalidation from one timer.

### Fixed

- Hosted live subscriptions on one socket share hint-time session lookups and periodic session revalidation while retaining per-query read-policy checks and typed revocation failures.

## 0.6.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.6.0 - 2026-10-30

### Added

- `@shivaedev/server`: Configure a direct or session-mode change listener with `config.listenDatabaseUrl` or `LISTEN_DATABASE_URL`, falling back to the application connection when unset.
- `@shivaedev/sql`: Supply `listenerClient` separately from the writing `client` to `postgresChanges`; set `connectionSetting` to identify that connection in diagnostics.
- `@shivaedev/sql/postgresLayer.ts` provides `postgresLayer(url, options)` with one native `PgPool` shared by `PgClient` and `SqlClient`. Reserved connections and client queries share `maxConnections`, and Layer shutdown waits for every socket to close.
- `appDatabase` and database-backed `appHost` expose the application's native `PgPool` service for packages that need reserved PostgreSQL connections.

### Fixed

- A denied per-hint session or query policy recheck ends the hosted live subscription with `QueryReadDenied` instead of silently dropping the hint. Custom consumers must handle this declared failure; automatic bound queries rerun their authorized read so the screen can show the denial.
- Retry worker-release heartbeat and poll failures on a bounded schedule, log their causes, and close the worker scope with the original cause when recovery fails. Heartbeats continue while jobs drain after a connection blip.
- Log change-listener loss and reconnect causes, and bound listener sub-scope cleanup without rewriting scope finalizers.
- Fail application database startup when its first PostgreSQL LISTEN or heartbeat fails, instead of waiting indefinitely.
- SQL decodes migration ledger, release ownership and change-coverage rows before using them. Malformed rows fail with `SchemaError` instead of being treated as current, pending or a different owner.
- SQL generates worker identities and change-listener heartbeat tokens through Effect's `Random` service.

### Breaking

- Listener startup deadlines now fail with `PostgresListenerError`, naming the connection setting, instead of `SqlError`. Consumers handling startup failures must also handle `PostgresListenerError` from `@shivaedev/sql/PostgresListenerError.ts`. Hosts using transaction-pooled application URLs must set `LISTEN_DATABASE_URL` or `config.listenDatabaseUrl` to a direct or session-mode connection to the same database. Native SQL startup failures still use `SqlError`.
- Server's PostgreSQL construction and address helpers move to sql. Consumers of `@shivaedev/server/adapters/postgresClient.ts` must compose `postgresLayer` from `@shivaedev/sql/postgresLayer.ts` and read the native `PgPool` or `PgClient` service instead. Address-only consumers import `databaseAddress` from `@shivaedev/sql/databaseAddress.ts` instead of `@shivaedev/server/databaseAddress.ts`.
- `postgresChanges` and `listenForChanges` now expose `SqlError` during acquisition. Consumers that required an infallible Layer or Effect must handle or propagate this error. `heartbeatTimeout` bounds the first LISTEN acquisition and its first heartbeat; retry startup at the application boundary if desired. Established listeners continue to reconnect.
- Schema component failures now reach SQL migration and readiness callers, server startup and test-sql migration helpers with their original error, tag and cause, and log the component name. Handle the component's own error instead of a wrapping `MigrationError` with kind `Failed`. When annotating migration options with fallible components, supply their error type as the second generic parameter; the default describes components that cannot fail.
- Declare `WorkerRelease` through `defineService`. Consumers using the old class as a type must use `Context.Service.Identifier<typeof WorkerRelease>`; yielding the service and providing its value stay the same.

## 0.5.0 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.
- The starter's Railway deployment supplies `TRUSTED_PROXY=100.64.0.0/10` and `AUTH_CLIENT_IP_HEADER=x-real-ip` through its shared proxy configuration. Generated deployment docs explain the automatic Railway settings and when a host refuses to boot.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

### Breaking

- `@shivaedev/server` refuses to start a session host bound to a non-loopback address without proxy trust, with a typed `TrustedProxyRequired` error naming the missing setting. Set `TRUSTED_PROXY` to your proxy's peer IP addresses or CIDR ranges, set `config.trustedProxy`, or deploy with the starter's Railway configuration. Local loopback hosts keep working without it.

## 0.4.0 - 2026-10-29

### Added

- Forwarding proxy fixtures relay WebSocket upgrades, including the same origin and trusted proxy headers as HTTP requests. Existing proxy URLs also work for socket clients.

### Fixed

- Revoked bearer and cookie change subscriptions end with typed `Unauthorized` from session middleware, without racing a host-initiated socket close. Later protected calls on the shared socket reject the revoked session.

### Breaking

- Contract clients use Effect RPC over a shared WebSocket by default. Replace `httpClient`, `transformClient` and `serialization` client options with a native `protocol` Layer for custom transports. Node clients can supply upgrade `headers` and a `webSocketConstructor` Layer; browsers use their session cookie automatically.
- Mounting a bound query subscribes before its first authorized read; unmounting releases its subscription. Use `live: false` when binding an ordinary client without subscriptions. Query preparation alone no longer opens a change stream.
- Hosts serve live subscriptions on the WebSocket upgrade at the RPC path. Move HTTP `$changes` consumers to Effect RPC's socket protocol; the POST route serves ordinary RPC only. Configure development proxies to forward WebSocket upgrades.
- React session boundaries bind shared sockets to the identified session, so replacing an account upgrades with its current cookie. They also ask the auth owner to recheck when the live socket closes. Keep `recheck` safe to call after a network interruption; the auth owner still decides whether the session ends.

## 0.3.1 - 2026-10-29

### Fixed

- The application host constructs services, handlers and routes before listening, so startup connections are refused until requests can be answered.
- Server and HTTP modules import Node platform modules directly to avoid loading Redis during startup.
- Generated apps import Node platform modules directly, and deployment stories allow enough time for their sequential cold processes without a fixed timeout on each startup health probe.

## 0.3.0 - 2026-10-28

### Added

- Application HTTP routes registered through `appHost.routes` can use app services, with route construction errors and missing dependencies retained in the host's types. Generated apps register HTTP routes and static assets through this option.
- Application routes can answer foreign-origin preflights through native `HttpMiddleware.cors`. Host origin restrictions cover the configured RPC path and `/api/auth/*`, including `/api/auth`; other foreign origins still receive 403 there.
- Declare collection policies beside module contracts with `ModuleReadPolicies` and combine them with `mergeReadPolicies`. Unclaimed collections are denied. Each policy receives the request's optional viewer.
- The application host accepts a merged `readPolicy` and checks queries and live hints inside native session middleware, using its resolved identity without another session lookup. Policies can use application services and return `Forbidden` or `AuthUnavailable`.
- Query authorization and live-hint filtering check keys concurrently so native `Effect.request` resolvers can batch membership checks. Plain Effect policies remain supported.
- The application host provides Effect's native Crypto service during preflight and deferred construction as well as in application handlers, so commands can generate secure invite codes without ambient randomness.
- Story kits provide native TestCrypto with a fresh seed of 0 for each story, making generated invite codes reproducible. The application’s @effect/platform-node peer supplies its digest implementation.
- Ambient-randomness findings name Effect's Crypto service for secure values and Random for non-secure values.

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
- `authorizeReads` now takes `(effect, request, policy, viewer, denied)`, and policies take `(key, viewer)`. Pass `Option.some(resolvedIdentity)` or `Option.none()` before the denial effect. Existing unary policy functions may ignore the new viewer argument. Apps using `appHost` can replace custom read middleware with its `readPolicy` option and merge their modules' policy maps.

## 0.2.0 - 2026-10-27

### Added

- Session hosts bound to a non-loopback address without proxy trust warn at startup to configure `TRUSTED_PROXY` or `config.trustedProxy` before forwarding RPC requests.

### Fixed

- Development auth accepts both `localhost` and `127.0.0.1` over HTTP on any port when `PUBLIC_URL` is unset. Explicit `baseURL` and `trustedOrigins` options replace those defaults.
- Auth rate limiting uses the connection peer address without a trusted proxy, separating client buckets and avoiding Better Auth's missing-client-IP warning. Trusted forwarding still takes precedence, and untrusted forwarding headers are ignored.
- Supply the host's body-size limit to application routes, so bounded body readers enforce the same limit as RPC.

## 0.1.0 - 2026-10-27

### Added

- First release of `@shivaedev/server`, the application host extracted from `@shivaedev/platform`: `appHost`, the database layer and migrations, health, OTLP export, the redacting tracer and RPC serialization, development mode, the Promise runtime (`runtime/`) and Node subscription signals (`node-http/`). Modules sit at the package root, so `@shivaedev/platform/server/appHost.ts` becomes `@shivaedev/server/appHost.ts`. The `AppChanges` and `RedactionPolicy` service ids now name the package.
