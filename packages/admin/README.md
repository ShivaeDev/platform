# @shivaedev/admin

An application's admin area is the pages it declares and the screens it gives them. This package turns each page into native Effect operations behind one declared permission, serves them and guards their documents on the host, and builds the browser's admin routes, guards and navigation from the same pages.

## Declare the tools operators can use

Operators need one place to find the tools an application exposes, and an admin operation that forgot its permission check is a public operation. Here each admin page names its path and permission once; every operation on the page, including its generated change subscription, requires that permission, and the host serves and guards the page from the module that registers it.

```ts
const JobsPage = adminPage({ contract: Failed, permission: JobsPermission, route: { path: "/admin/jobs", title: "Jobs" } });

export const jobs = { admin: [serveAdminPage(JobsPage, FailedModule)] } satisfies AppModule;
```

`Failed` is the browser contract of an `admin.jobs` module with one `failed` query, and `FailedModule` is that module. The page exposes `admin.jobs.failed` and the generated `admin.jobs.$changes` subscription. Both require `JobsPermission`, which checks `ReadJobs` (`jobs.read`). A query-only contract has no command. The application grants this permission to its chosen roles.

## Using it

### How to think about it

With the application host, a generated query subscription returns its first authorized result after registering read keys. Bound admin screens consume that value in one RPC request. Raw subscription readers handle `Result` values alongside later change hints.

An admin page is a native `@shivaedev/contract` contract, normally the browser contract generated from a module built with `defineModule`, plus route metadata and one permission middleware. Its path, under `/admin/`, is its identity. The page applies that middleware to every operation in its contract, so no admin operation exists without a permission check. The application does the rest in two places. On the server, each module lists its pages in its registration's `admin` part as `serveAdminPage(page, module)`, and the host serves them all as one group and guards every `/admin` document. In the browser, the application lists one screen per page with `adminScreen` in one `adminApp`, which mounts the admin routes, guards them with each page's permission, sends `/admin` to the first page the viewer may open and renders the application's shell with the navigation the viewer may see. Admin supplies optional default React views for Users, Sessions and Jobs. The application owns the shell, custom views, styling and session policy.

### Declare a page

Write a page's operations once, as a module built with `defineModule` from `@shivaedev/contract/defineModule.ts`: each operation is its `payload` and `*run`, and `pnpm generate` writes the browser contract from the module. Give the module the page's permission middleware, so `run` can read `SessionUser`. Author RPC namespaces in the module name, such as `admin.jobs`. The module file is server code; for a wholly admin-only jobs feature, put it in `src/modules/admin/jobs/Failed.ts`:

```ts
import { JobsPermission } from "@shivaedev/admin/permissions.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { adminJobsWire } from "#generated/modules/admin/jobs/Failed.ts";
import { ListFailed } from "#modules/admin/jobs/server/ListFailed.ts";

export const Failed = defineModule({
	middleware: JobsPermission,
	name: "admin.jobs",
	operations: [ListFailed],
	wire: adminJobsWire,
});
```

Pass the generated contract, which has the module's name, to `adminPage` in the browser-safe `src/modules/admin/jobs/pages.ts`:

```ts
import { JobsPermission } from "@shivaedev/admin/permissions.ts";
import { adminPage } from "@shivaedev/admin/page.ts";
import { Failed } from "#generated/modules/admin/jobs/Failed.ts";

export const FailedPage = adminPage({ contract: Failed, permission: JobsPermission, route: { path: "/admin/jobs", title: "Jobs" } });
```

A page's path sits under `/admin/`; `/admin` itself is the admin index and belongs to no page. A page can also declare a detail page, `route: { path: "/admin/workspaces", detail: { path: "/admin/workspaces/$id", title: "Workspace" }, title: "Workspaces" }`, whose path is a descendant of the page's path and which takes the page's permission.

### Serve the pages

In the module's server registration, `serveAdminPage(page, module)` from `@shivaedev/admin/server/serveAdminPage.ts` serves the page from the module through its generated handlers, which run each query's read policy inside its handler, and applies the page's permission to every RPC of the module, including its generated subscription. The module must serve exactly its page's operations: TypeScript refuses a module whose operations differ from its page's, so a module with more operations cannot widen a page. A registration that brings only admin pages is `{ admin: [...] } satisfies AppModule`:

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
import { Failed } from "#modules/admin/jobs/Failed.ts";
import { FailedPage } from "#modules/admin/jobs/pages.ts";

export const failedJobs = { admin: [serveAdminPage(FailedPage, Failed)] } satisfies AppModule;
```

The server's `appModules` collects every module's pages, in module order, with `adminPages` from `@shivaedev/admin/server/adminPages.ts`, and hands the application host its group, handlers and document guard; pass the result's `admin` part to `appHost` as `admin: modules.admin`. The group holds the modules' RPCs, so the host takes each admin query's live keys and each admin command's `invalidates` from the module, never from the browser contract. The handler Layer requires the services the modules' operations yield and identity's `SessionPolicy`. Two pages whose RPC tags collide, including generated subscriptions, or whose paths or detail paths can match the same URL, including a static path that overlaps another page's `$` parameter, fail when the handlers are built; choose distinct routes rather than relying on route order. A custom host calls `adminPages(...served)` itself and serves its `group`, `handlers` and `documents`.

Declare application roles with `@shivaedev/access`, grant the relevant domain permissions explicitly, and supply that role set through the session or auth configuration of `@shivaedev/identity`.

### Guard the admin documents

The host mounts the pages' `documents`, a global HTTP middleware from `adminDocuments` in `@shivaedev/admin/server/adminDocuments.ts`, in front of whatever route serves the application's documents. A `GET` or `HEAD` for a page or its detail page requires the page's permission; `/admin` and `/admin/` require any page's permission, since the index sends each viewer on to the first page they may open; any other path under `/admin/` answers 404. A missing session answers 401 and a missing grant 403; these refusals and the 404 carry `Cache-Control: private, no-store`. Paths outside the admin area pass through untouched. An application with no admin pages gets no guard and leaves `/admin` to its own routes.

### Mount the admin area in the browser

The browser side lives in `@shivaedev/admin/client/adminApp.ts` and needs the optional React peers and `@tanstack/react-router`. Give each page a screen with `adminScreen(page, (client, connection) => routes)`: the callback receives the page's own bound client and returns TanStack route options for the page, with `component` and any loader, and a `detail` route when the page declares one. The page supplies the path, parent and permission.

```tsx
import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { FailedPage } from "#modules/admin/jobs/pages.ts";
import { FailedView } from "#modules/admin/jobs/client/FailedView.tsx";

export const failedScreen = adminScreen(FailedPage, (failed) => ({ component: () => <FailedView client={failed} /> }));
```

Each client module lists its own screens in the `admin` part, the third argument of `clientModule`. Importing `@shivaedev/admin/client/adminApp.ts` adds that part to `ModuleExtensions` of `@shivaedev/react`, so `@shivaedev/react` knows nothing about admin pages and the part still takes only screens:

```tsx
import { clientModule } from "@shivaedev/react/client/module.ts";
import { failedScreen } from "#modules/admin/jobs/client/failedScreen.tsx";

export const jobsModule = clientModule({}, () => ({}), { admin: [failedScreen] });
```

Where the application composes its client, give `adminApp({ modules, shell })` the client modules and the shell once; it returns the admin area's client module, which the app adds beside them, `clientApp([...modules, adminModule])`:

```ts
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { AdminShell } from "#client/admin/Shell.tsx";
import { modules } from "#generated/client/modules.ts";

export const adminModule = adminApp({ modules, shell: AdminShell });
```

Keep this file in `admin/`, as the starter's `src/client/admin/module.ts` does: it is admin-only code that imports the admin shell, and `imports/admin-paths` of `@shivaedev/quality` lets the app's `modules` file compose it and reports member code that imports it. The generated module list holds the member modules, so a member screen that imported the area would close an import loop through that list.

The navigation follows the order of `modules`, then the order of each module's `admin` list, so adding or removing a module adds or removes its pages without an edit elsewhere. Each page and detail route requires the page's permission: a signed-out viewer goes to sign-in and returns afterwards, and a viewer without the grant sees the router's not-found page. `/admin` redirects to the first page the viewer may open and shows not-found when there is none. The shell is the application's component; it receives `AdminShellProps`: the `pages` the viewer may open, as `AdminNavigation` entries with `path` and `title`, the `title` of the page or detail page the viewer is on, and the page as `children`. It stays mounted while the viewer moves between admin pages. Outside the area, `useAdminNavigation()` from `@shivaedev/admin/client/adminApp.ts` returns the same permitted entries, for a link into the admin area from the application's own pages, such as an Admin link shown only when the list is not empty. It reads the pages from the router the app mounts, so member code never imports the area, and it returns no entries in an app that mounts no admin area.

A module that owns admin pages keeps its screens beside its views in its `admin/` folder; the module's own `clientModule` lists them, and a module the application does not compose adds no page.

### Keep admin code in admin paths

An `admin/` path segment means admin-only code. A wholly admin-only feature lives under `src/modules/admin/<name>`, with its shared declarations, `server/` and `client/` there. Admin tools for a member feature stay inside that feature: `admin/` for the admin module and its browser-safe page declarations, `server/admin/` for its operations, and `client/admin/` for bindings and views. Each module reads only its own tables; compose another module's exposed operations for data it owns. Permissions enforce access regardless of the path.

The starter writes the statistics read once as an operation in [`src/modules/notes/server/admin/Read.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/server/admin/Read.ts):

```ts
import { Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { query } from "@shivaedev/contract/operation.ts";
import { notes } from "#modules/notes/model.ts";

const Totals = Schema.Struct({ notes: Schema.Number, pending: Schema.Number, words: Schema.Number });

export const Read = query("statistics", {
	reads: () => [notes.list],
	*run() {
		const sql = yield* SqlClient.SqlClient;
		const read = SqlSchema.findOne({
			execute: () => sql`select count(*)::int as notes, count(*) filter (where word_count is null)::int as pending,
				coalesce(sum(word_count), 0)::int as words from notes`,
			Request: Schema.Void,
			Result: Totals,
		});
		// An aggregate without grouping always returns one row.
		return yield* read(undefined).pipe(Effect.catchTag("NoSuchElementError", Effect.die));
	},
});
```

Its module, [`src/modules/notes/admin/Statistics.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/admin/Statistics.ts), lists that operation under the page's permission. [`src/modules/notes/admin/StatisticsPage.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/admin/StatisticsPage.ts) declares `StatisticsPage` with `adminPage` over the generated contract, and [`src/modules/notes/server/admin/registration.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/server/admin/registration.ts) serves the module:

```ts
import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
import { StatisticsPage } from "#modules/notes/admin/StatisticsPage.ts";
import { Statistics } from "#modules/notes/admin/Statistics.ts";

export const adminRegistration = [serveAdminPage(StatisticsPage, Statistics)] as const;
```

The read stays in notes because notes owns the table. The notes registration passes `adminRegistration` as its `admin` part. The page's [screen](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/client/admin/statisticsScreen.tsx) sits beside its view in `src/modules/notes/client/admin/`, and the notes [client module](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/client/module.tsx) lists it in its `admin` part.

### Built-in Jobs page

Serve `JobsPage` from `@shivaedev/admin/jobs/Page.ts` with `serveAdminPage(JobsPage, Jobs)`, with `Jobs` from `@shivaedev/admin/Jobs.ts`, the module behind the page, which is server code. The module requires `RegisteredQueues` from `@shivaedev/admin/server/RegisteredQueues.ts`: the queues operators may administer and the jobs runtime they run on. Provide it with `pgBossQueues` from `@shivaedev/admin/server/adapters/pgBossQueues.ts`, passing the application's existing `makePgBoss` service and each queue's name, optional display label, subject columns and payload Schema. The page exposes only those queues; a queue registered with the jobs runtime is not automatically available to operators.

```ts
import { Layer, Schema } from "effect";
import { Jobs } from "@shivaedev/admin/Jobs.ts";
import { JobsPage } from "@shivaedev/admin/jobs/Page.ts";
import { pgBossQueues } from "@shivaedev/admin/server/adapters/pgBossQueues.ts";
import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

const Mail = {
	name: "mail",
	label: "Email delivery",
	schema: Schema.Struct({ id: Schema.NumberFromString }),
	subject: [{ field: "id", label: "Message" }],
};
export const jobs = {
	admin: [serveAdminPage(JobsPage, Jobs)],
	services: pgBossQueues(JobsService, Mail).pipe(Layer.provideMerge(JobsService.layer({ jobs: [] }))),
} satisfies AppModule;
```

The `pgBossQueues` Layer requires the jobs service, the `PgBoss` client that `pgBossLayer` provides and the payload Schemas' decoding services, so the page's operations require only `RegisteredQueues`.

The queries are `admin.jobs.health`, `admin.jobs.counts`, `admin.jobs.running`, `admin.jobs.failed`, `admin.jobs.deadLettered` and `admin.jobs.job`. Counts take `{ queue }`; listings take `{ queue, limit, cursor? }` and return `{ jobs, next }`, where `next` is an `Option<string>`. The running listing returns `JobsRunning` entries from `@shivaedev/admin/jobs/Running.ts`, one per active job of the queue, oldest start first: its `queue`, `id`, `attempt`, `startedOn`, `deadline` and `timeLeft`, a `Duration` to the deadline that is negative once the deadline has passed. Both times and the time left come from PostgreSQL's clock, which the worker and pg-boss's expiry use, and the entry carries no payload. Job lookup takes `{ queue, id }` and returns `Option<JobsRow>`. Each job is a `JobsRow` from `@shivaedev/admin/jobs/Row.ts` carrying its queue, decoded payload, state, attempt and retry counts, output and timestamps. Dead-letter listings return `JobsDeadLetter` from `@shivaedev/admin/jobs/DeadLetter.ts`, which also carries `sourceQueue`, `sourceId` and `sourceOutput`. `sourceQueue` names the original queue, so readers can route to it directly. Once the original succeeds, its copies leave the dead-letter listing. Output and source output use the jobs package's `JobFailure | null` shape (`_tag` and redacted `message`). A zero page limit or malformed listing cursor is rejected as `BadRequest`. Timestamps use UTC `DateTime` values. Jobs decodes the durable payload and masks native `Redacted` values and sensitive keys before the RPC response. A row's `data` is an `Option<unknown>` for diagnosis; narrow it before reading fields. It is `None` when the stored payload no longer fits the queue's Schema, for example after a deploy that changed the payload, and the other jobs of the page stay readable. The stored payload then stays on the server, because without its Schema nothing knows which fields are secret. Result serialization does not run the queue's payload encoder or require its encoding services.

Schedule definitions from `defineSchedule` can be passed beside queues. For a worker-only schedule, share a browser-safe object such as `const Cleanup = { name: "cleanup" } as const`. Pass `Cleanup` to `pgBossQueues` and spread it into the worker's `defineSchedule({ ...Cleanup, cron: "17 3 * * *" })`. Scheduled runs use a null payload schema for failed and dead-letter listings and job lookup. With no queues, `pgBossQueues(JobsService)` serves health with no jobs and zero totals.

Health reads the declared queues in declaration order, including schedules registered by a separate worker service, and totals only those queues. It has the same refresh timing as jobs health. Unregistered names, including dead-letter queue names passed directly, fail with `JobsQueueUnregistered`. Stored rows that cannot be read become `JobsPayloadInvalid`; jobs operation failures become `JobsUnavailable`, carrying the operation name. These declared failures do not expose the original database error.

The `Jobs` module declares no commands, and its bound client has no retry operation. Serving the page performs no jobs read, and a failed jobs request leaves other pages available.

#### Mount the Jobs view

Pass the page's bound client from its `adminScreen`, or one from `makeClient` in `@shivaedev/contract/makeClient.ts`, and the queues given to `pgBossQueues` to `JobsView`. The view lists failed and dead-lettered jobs with readable failure messages, health, counts, pagination and detail. Its Running tab lists the selected queue's active jobs with their queue, ID, attempt, start time, deadline and the time left as of the last read, shows `past deadline` for a job whose deadline has passed while pg-boss has not yet expired it, and says `No running jobs.` when nothing runs. Like the other listings it pages ten jobs at a time and reads again on Refresh. A caller without `jobs.read` sees a permission refusal. Tailwind applications include `@source "../../node_modules/@shivaedev/admin/src/client";` in their client CSS.

```tsx
import { JobsView } from "@shivaedev/admin/client/JobsView.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";

const client = makeClient({ jobs: JobsPage.contract });
const { jobs } = client.api;

<JobsView api={jobs} queues={[Mail]} />;
```

For a retry-enabled page, pass `retry={client.runtime.fn(jobs.retry.run)}`. The view offers retry on failed originals; the server also requires `jobs.retry`. Omit both action props for a read-only view. Mount the view as the Jobs page's screen, so `adminApp` guards it with `JobsPage.route.permission`.

Queue and schedule labels replace internal names in the queue picker and selected queue heading. A queue's `subject` columns select fields from its masked inspection payload; numbers display as decoded values, and missing fields display `—`. A job whose payload no longer fits the queue's Schema says so in place of these columns. Native `Redacted` fields and sensitive keys remain masked. Failed and dead-lettered jobs use the same subject columns, with dead-letter copies under their source queue's tab rather than separate queue choices. String-only queue lists remain supported and show internal names without subject columns. `defineQueue` checks subject field names against its payload Schema; browser-safe declarations can use `SubjectColumn<typeof PayloadSchema>` from `@shivaedev/jobs/display.ts` to check columns before sharing them with the server.

## Declare retry explicitly

Use `JobsPageWithRetry` from `@shivaedev/admin/jobs/PageWithRetry.ts` and its module `JobsWithRetry` from `@shivaedev/admin/JobsWithRetry.ts` when administrators should be able to retry failed original jobs:

```ts
import { JobsWithRetry } from "@shivaedev/admin/JobsWithRetry.ts";
import { JobsPageWithRetry } from "@shivaedev/admin/jobs/PageWithRetry.ts";

const jobs = serveAdminPage(JobsPageWithRetry, JobsWithRetry);
```

This variant adds `admin.jobs.retry`, taking `{ queue, id }` and returning void. It requires `ReadJobs` (`jobs.read`) through the page middleware and `RetryJobs` (`jobs.retry`) from `@shivaedev/admin/permissions.ts` in the operation. A caller with only `jobs.read` receives `Forbidden` and the job stays failed. The operation uses the jobs package's existing retry for a failed job in a declared queue. Missing jobs and jobs in other states fail with `JobsNotFailed` from `@shivaedev/admin/jobs/NotFailed.ts`; unregistered queue names, including dead-letter queues, fail with `JobsQueueUnregistered`. A dead-letter copy's id cannot retry its original. A failed job whose payload no longer fits the queue's Schema can be retried too; the worker refuses it again until the code reads that payload.

A successful bound retry invalidates health, the affected queue's counts, its running, failed and dead-lettered listings, and the original job's detail. Health retains the runtime monitor's refresh timing.

### Run a schedule now

The retry-enabled page also exposes `admin.jobs.runScheduleNow`, taking `{ queue }` and returning `Option<string>` with the enqueued run ID. Declare a schedule as `{ name, label?, scheduleOptions?: { key? } }` without a payload Schema, or pass its `defineSchedule` definition. The operation calls the jobs service's `runScheduleNow` and requires the same `ReadJobs` and `RetryJobs` permissions as retry. It rejects queues and schedules not passed to `pgBossQueues` with `JobsQueueUnregistered`. The schedule's normal handler processes the run and its timetable stays unchanged.

Pass the schedule declarations and bound action to show **Run now** for a selected schedule:

```tsx
<JobsView api={jobs} queues={[Mail, Cleanup]} schedules={[Cleanup]} runScheduleNow={client.runtime.fn(jobs.runScheduleNow.run)} />;
```

### Built-in Users page

Serve `UsersPage` from `@shivaedev/admin/users/Page.ts` with `serveAdminPage(UsersPage, Users)`, with `Users` from `@shivaedev/admin/Users.ts`, the module behind the page, which is server code. The module requires identity's `UserDirectory` and `AccountDeletion` services. Provide `betterAuthUserDirectory(AppAuth)` from `@shivaedev/identity/server/better-auth/userDirectory.ts` and `accountDeletion(AppAuth)` from `@shivaedev/identity/server/better-auth/accountDeletion.ts`, with the application's auth declaration that `betterAuthMount` also reads. Identity owns the PostgreSQL reads and role writes, including custom auth mappings. For example, `user.modelName: "users"` in the declaration's options makes the Users view open and page through `users`; mapped name, email, role and creation-time columns are used as well. The page reads identity's exported `userKeys.list` collection, so role changes refresh open user lists.

Each user stores one role string accepted by `AppAccess.Role`. Each role declares an explicit permission list in application code. The Users area assigns roles; it does not edit their grants.

Mount the view as the Users page's screen, with the page's bound client or one from `makeClient`. Tailwind applications include `@source "../../node_modules/@shivaedev/admin/src/client";` in `src/client/entry.css`:

```tsx
import { UsersView } from "@shivaedev/admin/client/UsersView.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";

const client = makeClient({ users: UsersPage.contract });
const { users } = client.api;
const changeRole = client.runtime.fn(users.changeRole.run);

<UsersView roles={AppAccess.Role.literals} list={users.list.query} changeRole={changeRole} deleteUser={users.delete} />;
```

To show people a name instead of a role's key, put `RoleNamesContext` from `@shivaedev/admin/client/RoleNamesContext.ts` around the view:

```tsx
const roleNames = { member: "Member", owner: "Account owner" } satisfies Partial<Record<typeof AppAccess.Role.Type, string>>;

<RoleNamesContext.Provider value={roleNames}>
	<UsersView roles={AppAccess.Role.literals} list={users.list.query} changeRole={changeRole} deleteUser={users.delete} />
</RoleNamesContext.Provider>;
```

`admin.users.list` takes `{ limit, cursor? }` (1–100 users) and returns `{ users, next, canChangeRoles, canDeleteUsers, viewerId }` ordered by user id. Each user has id, name, email, role and a UTC sign-up time, and a `username` when the application enables Better Auth's username plugin; the view shows it under the name. The page's operations and generated subscription require `ReadUsers` (`users.read`), enforced by `UsersPermission`. Serving installs this middleware using `SessionPolicy`.

`admin.users.changeRole` takes `{ userId, role }` with the role as a string, since one page serves every application. The user directory refuses a role the application does not declare with `AuthUnavailable`, before anything is written, so the role set passed to `betterAuthUserDirectory` decides which roles exist. The operation also requires `AssignRoles` (`roles.assign`) from `@shivaedev/identity/roles.ts`. The view shows a role select only to callers with that permission; everyone else reads the role as text. The role cell and the select show the name that `RoleNamesContext` gives each role, and the role's key for a role without one. Role writes use identity’s `assignRole` verb, serialize in a transaction and return `LastRoleAssigner` (from `@shivaedev/identity/roles.ts`) if replacing the final holder's role would remove `roles.assign`, regardless of the role's name. A missing user returns `NotFound`. Changes invalidate the list after commit and emit an Effect log with actor id, target id, role and timestamp.

`admin.users.delete` takes `{ userId }` and requires `DeleteUsers` (`users.delete`) from `@shivaedev/identity/roles.ts`. The view shows a Delete button on every row but the viewer's own only to callers with that permission, and asks for confirmation in the page before deleting. A caller who asks to delete themselves is refused with `Forbidden`; people delete their own account from their account settings, where it asks for their password. The deletion runs `UserDirectory.deleteUser`: the user's owned rows, sessions and sign-in accounts go in one transaction, their next session check answers signed out, and the list refreshes after commit. Deleting the final holder of `AssignRoles` returns `LastRoleAssigner`, and a missing user returns `NotFound`; the view shows each reason. A deletion emits a `User deleted` Effect log with actor id, target id and timestamp.

Applications can call `listUsers(input)`, `changeUserRole(input)` and `deleteUser(input)` from `@shivaedev/admin/server/users.ts` on the server. Each requires `UserDirectory` from the Effect environment, and `deleteUser` also `AccountDeletion`. These enforce their respective domain permissions using `SessionUser`. Identity resolves the caller's stored role through the session policy.

Route role writes through `UserDirectory.assignRole` to retain the final-assigner policy. Identity's mount serves none of Better Auth's admin addresses, which write roles outside that policy. Better Auth's server-side APIs stay available for trusted code such as a bootstrap command.

### Built-in Sessions page

Serve `SessionsPage` from `@shivaedev/admin/sessions/Page.ts` with `serveAdminPage(SessionsPage, Sessions)`, with `Sessions` from `@shivaedev/identity/Sessions.ts`. Serving installs this middleware using `SessionPolicy`. The page uses identity's `identity.sessions` contract and `sessions.manage` permission.

```tsx
import { SessionsView } from "@shivaedev/admin/client/SessionsView.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";

const { sessions } = makeClient({ sessions: SessionsPage.contract }).api;

<SessionsView currentSessionId={currentSession.id} list={sessions.list.query} revoke={sessions.revoke} onCurrentSessionRevoked={signOut} />;
```

The view lists signed-in sessions with the user's name and email, started, last activity and expiry times. It marks the supplied current session id and asks for confirmation in the page before revoking. A successful revoke refreshes the bound list. Revoking the current session calls `onCurrentSessionRevoked`; the application uses that callback to clear its auth state and navigate to sign-in. The starter mounts this page at `/admin/sessions` and connects the callback to its sign-out flow.

### Dates in the built-in views

The Users, Sessions and Jobs views show each time as a date and a time with seconds and the zone's short name, such as `20 Oct 2026, 14:34:56 CEST`, in the browser's locale and time zone. Every time is a `<time>` element whose `dateTime` attribute keeps the UTC instant in ISO form.

### Permissions on page operations

`adminPage` requires a permission middleware, including for custom pages. It applies that middleware to the whole contract and exposes its permission as `page.route.permission`, and `serveAdminPage` applies the same middleware to every RPC of the page's module, including its generated subscription. Queries need no repeated page-grant policy. A module query's own read policy can restrict access further. Bound live queries use the same page grant as one-off reads.

### Install and limits

Install `@shivaedev/admin` with its required `effect` peer. Page declarations and server code need no React stack. To use `adminApp` and the optional default views, also install the optional peers `react`, `@effect/atom-react`, `@shivaedev/react` and `@tanstack/react-router`. The package has no root entry; import the module that defines the name.

Page declarations are browser-safe and add no transport. Serving lives under `/server`, and modules built with `defineModule`, such as `Users.ts`, are server code whose browser contracts are in `/generated`. The package's build writes `src/generated` and `dist/generated` before compiling, so the published archive holds them although the repository does not commit them. `adminApp` under `/client` and the optional default Jobs, Users and Sessions views under `/client/adapters` use React. Applications own their shell and styling.

This package declares the permission middleware and does not resolve sessions. `permissionLayer` from `@shivaedev/identity/server/permissionLayer.ts` resolves each request's session through the session policy the application supplies, then checks the page's permission.
