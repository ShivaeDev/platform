# @shivaedev/server

The application host for Effect apps: you describe the app once, and its web server, its worker and its migration start from that description. The web server serves native RPC and static assets over Node HTTP, checks sessions, redacts diagnostics and exports traces.

For live queries, the host checks policies and registers read keys before reading and delivering the first result on the subscription. Every later matching change reloads the subscriber’s session and reruns its authorized handler in the process holding the socket. Each subscription keeps a result hash in memory, coalesces one pending rerun while another runs, and pushes changed values without a client read.

## Why you want this

Every Effect application needs the same server shell: check the migrations, open a pool, serve RPC with bounded bodies and trusted proxies, keep secrets out of logs and traces, shut down cleanly. Assembling that by hand per app is a week of careful work and a long list of ways to get it subtly wrong. Here it is one call:

```ts
import { start } from "@shivaedev/server/adapters/start.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";

start(webHost(app, web));
```

The process checks that the database is migrated, serves the RPCs of your modules at `/rpc` and the built client beside them, and stops in order on a signal. [Start your app](#start-your-app) shows the two files it imports.

## Using it

### How to think about it

The host composes pieces that live in their own packages. Request identity, sessions, Origin policy, permissions and Better Auth come from [`@shivaedev/identity`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#readme); shared failures and redaction from [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme); outside HTTP calls from [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme). This package hosts them: `webHost` serves the modules of an app with its session policy and database.

The RPC host composes contract's `CommandGuard` with `publishCommand` and the `CommandPublication` port from `@shivaedev/changes/commandPublication.ts`. Session middleware supplies the viewer. Successful commands publish declared changes after their handlers finish committing, deduplicating changes already announced by the handler. Publication retries do not repeat the write; exhausted retries request a live resync while preserving the committed result. Failed commands publish no declared changes. A command that carries a sync token has it sent behind its keys through the same port once its handler has finished, including when it has no keys left to publish, and the host hands each token it receives to its live streams of the client the token names. A failed command sends no token. The host also serves the `platform.liveSync.request` command of contract's `LiveSync`, which writes nothing and exists to carry a token; [When a command's change is on the screen](https://github.com/ShivaeDev/platform/tree/main/packages/contract#when-a-commands-change-is-on-the-screen) describes what clients build from it.

### Adopt the host before replacing an existing API

For an app migrating from tRPC or another HTTP API, omit both `group` and `handlers` and mount the existing API through `routes`. This is a supported migration step towards native RPC; new apps use native contracts and handlers. Without a group the host installs no native RPC endpoint or RPC preflight policy, so an existing API can keep `/rpc`. The existing API continues to own its authentication and CORS policy. Supply `sessions` only if application routes or browser error reporting need the host's session policy. A host given no `sessions` leaves `SessionPolicy` among its Layer's requirements when a route reads it, so the missing policy fails to typecheck instead of failing a request.

```ts
import { Effect } from "effect";
import { HttpRouter } from "effect/http";
import { appHost } from "@shivaedev/server/appHost.ts";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { handleRequest } from "./existing-api.ts";

const Routes = HttpRouter.add(
	"POST",
	"/api/trpc/*",
	fetchRoute((request) => Effect.promise(() => handleRequest(request))),
);

const Server = appHost({
	routes: Routes,
	config: { host: "0.0.0.0", maxBodySize: 1024 * 1024 },
});
```

`handleRequest` is the app's existing `(request: Request) => Promise<Response>`, mounted through `fetchRoute` as described in [Fetch API routes](#fetch-api-routes): the body it receives is bounded by `MAX_BODY_SIZE` or `config.maxBodySize` with a 413 beyond it, and its client address follows `TRUSTED_PROXY`. Set `TRUSTED_PROXY` to the actual proxy peer; the host still requires trust when binding publicly. This setting does not install authentication or an Origin guard around application routes.

The host provides scoped `services`, `/health`, HTTP tracing with incoming W3C trace context, and diagnostic redaction. This entry needs `@effect/platform-node` and runs without `@effect/sql-pg`. Health returns 503 without SQL and 200 with reachable PostgreSQL. An app with a database starts with [`webHost`](#start-your-app), whose `routes` take the existing API in the same way. Add the native `group`, `handlers` and session policy as the app adopts native RPC, alongside any remaining HTTP routes.

Host option types include this HTTP-only shape. A wrapper that reads native RPC options first narrows with `options.group !== undefined` before reading `group` or `handlers`.

### Prepare local development

`setupDatabases()` from `@shivaedev/server/setupDatabases.ts` reads `DATABASE_URL` and `TEST_DATABASE_URL` through Effect Config and prepares both local databases with `@shivaedev/local-postgres`. Database names come from those URLs. `DOCKER_HOST` and `DOCKER_CONTEXT` are optional. Missing database URLs fail with a typed Config error; setup command failures retain their local-postgres error tags. Provide `ChildProcessSpawner` at the setup entry point, for example with `Effect.provide(NodeServices.layer)` before `NodeRuntime.runMain`. Migrations remain the application's responsibility.

`development({ server, worker?, conditions? })` from `@shivaedev/server/adapters/development.ts` starts the application entry points with Node's watch mode and runs `pnpm exec vite`. The processes keep the code that Node compiled in `node-compile-cache` in the system's temporary directory, or in the folder that `NODE_COMPILE_CACHE` names, so a restart after a saved file does not compile everything again. Leave `worker` out when the web process runs the jobs. Supply paths relative to the application directory and any export conditions its code needs. Provide `NodeServices.layer` to run it. When a process exits, the other processes stop and the Effect returns the first exit code, which the entry point can assign to `process.exitCode`. Use `runDevelopment(options)` from the same module for the Node entry point with that runtime wiring included.

### Start your app

You describe the app once, and its web server, its worker and its migration each start from that description. The file with the description imports nothing that starts:

```ts
import { mailerLayer } from "@shivaedev/email/server/mailerLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";

export const app = {
	database: {},
	jobs: { client: pgBossLayer(), runIn: "worker", services: mailerLayer() },
	modules: appModules(modules),
} satisfies AppDescription;
```

What only the web server has goes into an Effect of its own. It runs once the database and the services of the modules are open, so it can `yield*` them:

```ts
import { Effect, Layer } from "effect";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";
import { AppAuth } from "#server/AppAuth.ts";

export const web = Effect.gen(function* () {
	const { routes, sessions } = yield* betterAuthMount(AppAuth);
	return {
		assets: { root: "dist", spa: true },
		routes,
		sessions: Layer.succeed(SessionPolicy, sessions),
	} satisfies WebOptions;
});
```

Each process then has a file with one call. `start` runs the process until its host stops it, and a normal stop ends with exit code 0:

```ts
import { start } from "@shivaedev/server/adapters/start.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";

start(webHost(app, web));
```

| Process   | Its file runs                          | What it does with migrations that are missing         |
| --------- | -------------------------------------- | ----------------------------------------------------- |
| Migration | `NodeRuntime.runMain(migrateApp(app))` | Applies them, notes the release in the database, ends |
| Web       | `start(webHost(app, web))`             | Refuses to start and names them                       |
| Worker    | `start(workerHost(app))`               | Waits for them for up to five minutes                 |

**No process migrates the database as it starts.** Run the migration before each deployment, as Railway's pre-deploy command does in the [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter), and by hand after you write a migration.

Every database connection carries the name of its process, `web`, `worker` or `migrate`, so `pg_stat_activity` shows who holds one.

#### Decide where the jobs run

With `runIn: "worker"` the web server only adds jobs, and says in its log that a worker runs them. An app with a single service sets `runIn: "web"` and has no worker file. `jobs.services` is built only where the jobs run, so that is the place for what they alone need, such as the mailer. A description whose modules have workers does not compile without `jobs`.

At a deployment the new workers wait until the old ones have finished their active jobs. The process knows its release from `RAILWAY_GIT_COMMIT_SHA`. On Railway without that variable it logs one warning and starts, and then nobody waits for anybody.

#### Settings

| Variable        | Without it                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------- |
| `DATABASE_URL`  | The process stops                                                                               |
| `HOST`          | `127.0.0.1`, which only this computer reaches                                                   |
| `PORT`          | 3000                                                                                            |
| `TRUSTED_PROXY` | No proxy is trusted. A web server that others can reach, such as `HOST=0.0.0.0`, does not start |
| `MAX_BODY_SIZE` | 1 MiB for each call. `maxBodySize` of the web options sets it in code                           |

A missing or wrong setting stops the start with one line, such as `WrongSetting: DATABASE_URL is not set`. The line never holds the value.

#### What else a description can say

- `preflight` is a Layer that is built before the database is opened. An app that reads its own settings there stops at a wrong one before it has touched anything, and everything later can use what the Layer provides.
- `sensitiveKeys` names fields that logs and traces mask in addition to those that your schemas mark.
- `database.maxConnections` limits the pool. `database.settings` holds [PostgreSQL's own settings](#postgresql-server-settings).
- `database.migrationsTable` names the table that lists the applied migrations. **Never change it in an app that is in use:** its next migration would run every migration again.

An app without `modules` leaves the field out. A web server without RPCs needs no `sessions`. One whose RPCs only this computer may call sets `policy: "loopback"` instead.

#### Start it in a test

Spread the description and add `replacements`, a Layer that takes the place of what the modules use by default. The settings come from Effect's `ConfigProvider`:

```ts
import { ConfigProvider, Layer } from "effect";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";

const jobs = makePgBossTesting();
const replacements = Layer.succeed(JobsClientFactory, jobs.clientFactory);

export const host = webHost({ ...app, replacements }, web).pipe(
	Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": databaseUrl, "PORT": "0" } }))),
);
```

`PORT: "0"` takes any free port. The starter's [test host](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/test-support/host.ts) shows the rest.

### Register modules

For feature modules, install the optional peer `@shivaedev/admin` and declare each registration with `satisfies AppModule` from `@shivaedev/server/AppModule.ts`. A registration takes one of three forms. A defined module registers as `module:` and takes its name from the module itself, so its registration gives none that could disagree. An RPC group served by hand-written handlers registers as `group` plus `handlers` plus a `name`, because nothing else names it. A registration that serves no RPCs, such as an application's foundation or a registration with only admin pages, ports, queues or workers, names neither and may give a `name`. Every form lists only what it contributes: `services` when it has a service Layer of its own, and `migrations: { loader, components? }` when it owns tables; a registration without either leaves the field out. `migrationsIn(directory)` from `@shivaedev/server/migrationsIn.ts` takes the folder that contains `migrations`, the same argument as `loadMigrationsIn` from `@shivaedev/sql/loadMigrationsIn.ts`, and returns `{ loader }` for the `migrations` folder in it, found by `loadMigrationsIn` under Node's `NodeServices.layer`, so a registration beside its `migrations` folder writes `migrations: migrationsIn(import.meta.dirname)` and needs the optional peer `@effect/platform-node`. Each migration in the folder is a `.ts` file; one whose SQL lives in a `.sql` file reads it and runs it with `sqlScript` from `@shivaedev/sql/sqlScript.ts`, as the [sql README](https://github.com/ShivaeDev/platform/tree/main/packages/sql#postgresql-migrations-one-discovered-folder) shows. Register caller-dependent Layers in the optional `requestServices` slot beside global `services`. Keep default adapters in its optional `ports` Layer, list the admin pages it serves, each `serveAdminPage(page, module)` from `@shivaedev/admin/server/serveAdminPage.ts`, in `admin`, and declare owned `queues` and a `workers` Layer on the module. `jobModule` from `@shivaedev/jobs/server/jobModule.ts` supplies those two fields from a jobs registration list.

An application built with [`@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build#the-servers-module-list) writes no such list: its generator finds every exported registration written `satisfies AppModule` and writes them to `src/generated/server/modules.ts` in the order of their files' paths, and the application passes that list to `appModules` beside the registrations that are not module folders, such as its foundation, so a module is registered by creating its folder. Admin navigation and the order in which `appModules` composes Layers follow the list. What the merged Layers provide and the migrations do not depend on it, because migrations run by their number. An application that needs another order renames a module's folder, or composes that registration beside its foundation where the generator does not find it, such as a function that returns it.

A module defined with `defineModule` from `@shivaedev/contract/defineModule.ts` registers as `module:`, and the host builds its group and its handlers with `moduleHandlers`. Its handlers need the services its operations' `run` and read policies yield, less what its middleware and subject provide per call; the registration's `services` and `ports` provide them, except the SQL client and the other services the host provides. An RPC group that is not a defined module, such as a contract served by hand-written handlers, registers as `group` plus `handlers` instead. A registration that only brings an admin page writes just `admin`, and all three sit in one application's module list:

```ts
import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { notesWire } from "#generated/modules/notes/Notes.ts";
import { Create, Get } from "./notes/operations.ts";
import { Drafts, readDraft } from "./drafts.ts";
import { Usage, UsagePage } from "./usage.ts";

export const Notes = defineModule({ name: "notes", operations: [Create, Get], wire: notesWire });

export const notes = { migrations: migrationsIn(import.meta.dirname), module: Notes } satisfies AppModule;

export const drafts = {
	group: Drafts,
	handlers: rpcHandlers(Drafts.application, { "drafts.read": readDraft }),
	name: "drafts",
} satisfies AppModule;

export const usage = { admin: [serveAdminPage(UsagePage, Usage)] } satisfies AppModule;
```

The host's one boundary answers a retryable failure an operation does not declare as `ServiceUnavailable` and anything else undeclared as `InternalServerError`, for defined modules and hand-written contracts alike. A crash in an RPC middleware is answered the same way and fails only its own call. Their messages default to `The service is unavailable. Try again later.` and `Something went wrong. Try again.`. Give `appModules` the application's own words once, and the boundary uses them for every module, as do MCP tools implemented with `toolHandlers` from `@shivaedev/mcp/toolHandlers.ts` on a host whose `services` include the returned `services`; the cause never reaches the client:

```ts
const modules = yield* appModules([notes, tasks], {
	wording: {
		message: "Notes hit an unexpected problem.",
		unavailable: "Notes couldn't read or save just now. Try again in a minute.",
	},
});
```

A defined module's generated handlers check each query's read policy with the module's services. Hand-written handlers would move that check to the host's read-policy guard, in the handlers' own context, so a defined module would have two paths. `AppModule` refuses a defined module as `group` at compile time, and the host refuses to start when any query of a defined module is served by another handler: it fails with `HandWrittenModuleHandlers` from `@shivaedev/server/HandWrittenModuleHandlers.ts`, whose `module`, `queries` and `message` name the module, each affected query and the `module:` registration to use instead. Fakes in this repository's own stories opt out through `replacedModuleHandlers` in the package's test support, which is not published.

`appModules` refuses a registration list in which a defined module's operation yields a service that no registration's `services`, `ports`, `requestServices` or `applicationServices` provide and the host does not provide, as it provides the SQL client, `Reactivity`, the `effect/crypto` services and `ColumnKey`. The second line of the compiler's message names the module, the operation and each missing service:

```text
src/test-support/compiler-fixtures/unprovidedService.ts(26,12): error TS2345: Argument of type '[{ module: Module<"imports", readonly [ServedCommand<"importTitle", Struct<{ id: Number; }>, String, Flat<Automatic>, Effect<string, never, NoteSource>>] & readonly ModuleOperation[], ModuleRequirements<...>, never, undefined, undefined>; services: Layer<...>; }]' is not assignable to parameter of type 'readonly [{ module: Module<"imports", readonly [ServedCommand<"importTitle", Struct<{ id: Number; }>, String, Flat<Automatic>, Effect<string, never, NoteSource>>] & readonly ModuleOperation[], ModuleRequirements<...>, never, undefined, undefined>; services: Layer<...>; }] & { ...; } & OperationServicesNotProvided<...>'.
  Type '[{ module: Module<"imports", readonly [ServedCommand<"importTitle", Struct<{ id: Number; }>, String, Flat<Automatic>, Effect<string, never, NoteSource>>] & readonly ModuleOperation[], ModuleRequirements<...>, never, undefined, undefined>; services: Layer<...>; }]' is not assignable to type 'OperationServicesNotProvided<"imports", "importTitle", NoteSource>'.
```

A service may come from another registration in the same list. The `replacements` Layer only overrides default ports, so a service that only the replacements provide is refused too: give it a default in a registration's `ports`. A service the application provides around the host instead belongs in a registration. A service that the web server's `web` Effect builds, such as one that needs the auth `betterAuthMount` returns, exists only once the modules' services are open: name it in a registration's `applicationServices` with `applicationServices<Grants>()` from `@shivaedev/server/applicationServices.ts`, as in `{ module: ConnectedApps, applicationServices: applicationServices<Grants>() } satisfies AppModule`, and provide it in the `services` of the options that `web` returns. The declaration names services by type alone and only lets `appModules` count them. The module's handlers still require it, so the web host requires it, and the application cannot start, until those `services` provide it. The check reads each module's services from its registration's own type, so it refuses a registration typed as `AppModule`, returned by a helper typed that way, or whose `module` is typed as `RegisteredModule`: that type has lost the services the module's handlers need. A `group` plus `handlers` registration typed as `AppModule` is refused too, because its type is the same. Declare the registration with `satisfies AppModule` instead.

`appModules` returns an Effect that rejects duplicate queue names before building any host. `DuplicateModuleQueue` from `@shivaedev/server/DuplicateModuleQueue.ts` identifies `queue`, `firstModule` and `secondModule`, naming a defined module by its own name, and `firstAdminPage` and `secondAdminPage`, the path of the first admin page of a registration without a name. Its message names a registration without a name by that page, or else says it has no name and to give it one. Repeating a name within one registration also fails. It combines the native RPC groups, handler Layers, the migration loaders and schema components of the modules that declare `migrations`, skipping the rest. It serves every registration's admin pages, in list order, as one group with their handlers, and returns them as `modules.admin`: the `pages` for navigation and the `documents` guard. `webHost` mounts that guard in front of its document routes, so every `GET` or `HEAD` under `/admin` needs the matched page's permission, `/admin` itself any page's, and an unknown admin path answers 404, as the [admin README](https://github.com/ShivaeDev/platform/tree/main/packages/admin#guard-the-admin-documents) describes. The guard reads the host's `sessions`, so modules with admin pages do not compile on a web server without `sessions`. Migration numbers belong to one application-wide sequence.

The host builds `services` once for its lifetime and builds `requestServices` once per RPC call, including each call on a persistent WebSocket connection. Native RPC middleware supplies the request services after the identity middleware of the module or contract resolves the caller. The request Layer wraps every RPC the host serves, admin pages' RPCs included, whichever registration supplied it. A request service therefore needs every served RPC to provide what it requires: a service that requires `Subject` needs `selfSubject` or `accountSubject` on every contract, and one that requires `SessionUser` or `Identity` needs an identity middleware, such as `AuthenticatedUser` or an admin page's permission, on every contract. Otherwise the host's Layer still requires that service and the application cannot launch it. A service that answers for accounts named in its arguments, as identity's `AccountClock` does, requires no caller and belongs in global `services`. Request services yield global dependencies from the enclosing environment; leave those global Layers out of the request Layer so they are reused. `appModules` rejects global services that require caller context or a service registered in the request slot.

A `defineService` declares its dependencies in `requires` and its operations yield them. Keep each operation in an `Effect.fn` file beside `service.ts`, with a span named for the final segment of the PascalCase service ID and the operation: `RequestViewService.read` for a service ID ending in `/RequestViewService`. Register its Layer in `requestServices` when those dependencies include the caller. Its initializer can capture caller values and allocate an `Effect.cached` value: repeated reads share that value within one request, and the next request computes it again. Operations yield the service and call its methods. Register an infallible acquisition Layer in this slot; operation failures keep their contract's typed error channel. The host-version stream does not acquire application request services.

The `replacements` of a description take precedence over the combined default `ports` before module `services` acquire dependencies, in the web server and in the worker. Leave these ports unprovided in the module's service Layer; an adapter already captured by `Layer.provide` inside that Layer cannot be replaced from outside it. A port that nothing provides, and what the replacements need themselves, stay in the requirements of the host, so the app does not compile until they are provided.

`workerHost` builds its database, services and workers inside the same redaction policy as `webHost`, and exports through the same OTLP pipeline, so do not provide `otlpTracing` around it. Its jobs Layer logs `Worker ready to take jobs` inside that pipeline once its workers fetch, as [jobs describes](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md#hand-over-to-a-new-release), so the application writes no readiness log of its own. Anything an application composes around the Layer that `workerHost` or `webHost` returns, such as `Layer.tap(() => Effect.logInfo(...))`, runs outside the host's redaction and exporter; put startup work in the `services` or `workers` of a module instead. Its logs, the causes its installed error reporters receive and its exported spans mask three sources: the built-in credential-shaped name rules from `@shivaedev/errors`, the names in the description's `sensitiveKeys`, and the names of fields that the models of the repositories it builds mark sensitive with `sensitive: true` or a Redacted schema. A worker serves no RPC group, so no RPC schema adds names and no failure frame is masked. A job handler logs a stored row with that field as `<redacted>`, while what the job writes keeps the value. The jobs package logs each job attempt that fails or reaches its deadline, with the failure as the line's cause, and the worker masks that line like its other logs. It reports nothing to the installed error reporters; a handler that wants a failure reported does so in its own Effect, as `Effect.withErrorReporting` does, and the worker masks the reported cause too.

The host builds services before it starts HTTP and closes them after HTTP stops answering, so on shutdown a web server that runs jobs lets active jobs finish before the pool closes. Once another process records a newer release, the jobs Layer stops fetching and logs `Workers paused for another database release` while HTTP keeps answering, and the new release's workers fetch only after the old ones have drained. A web server that runs no jobs takes no part in that hand-over, so it never holds back another release's workers. When the recorded release is another one as the workers register, they wait for their own and the host logs `Workers wait for database release <release> to be recorded` once at warning level, with the recorded release as `recordedRelease`. The jobs Layer logs `Worker ready to take jobs` once its workers fetch, inside the host's redaction and export: the line means that this process fetches jobs, not that it has started.

The host needs the optional peers `@effect/platform-node` and `@effect/sql-pg` at the workspace's Effect version. An app without a database imports `appHost` from `@shivaedev/server/appHost.ts` and needs only the Node peer.

The `sessions` Layer provides one identity `SessionPolicy` to handler middleware, sockets, change subscriptions and application routes. Construct it with `Layer.succeed(SessionPolicy, { origin, provider, roles })`; policy readers take no policy argument.

A session host also installs identity's subject resolver for contracts with `subject: selfSubject`, `subject: accountSubject(...)` or `subject: delegatedSubject(...)`, whose rule's service the host's `services` must provide or the host fails to start. It resolves the session account or authorizes the account a call names in its `x-platform-subject` message header, falling back to that header on the transport, before the handler runs and again before each update of a live query, supplies the branded `Subject` plus the actor's `Identity` and `SessionUser` to the request, and returns the declared typed refusal when delegation is denied. Business payloads do not carry an owner id. See [declared request subjects](https://github.com/ShivaeDev/platform/tree/main/packages/identity#declared-request-subjects) for declarations and session profile requirements.

Omit `services` when the web server has no service Layer of its own. Handler requirements remain explicit.

Pass application HTTP endpoints through `routes`, including routes that read app services. Use `handlers` for RPC implementations and their middleware Layers. `routes` accepts native HTTP router Layers; the host supplies `services` during route construction and request handling, preserves route Layer build errors and leaves missing services in the host’s requirement type.

Every request matched by `routes` logs one `HTTP request` entry at Info through Effect's installed logger by default, including error responses. Its structured annotations are `http.method`, `http.route` (the registered route template), `http.status`, `http.duration` (milliseconds until the response is ready) and `requestId` (a generated UUID). The entry omits request and response headers, cookies, authorization values, URL parameter and query values, and bodies. No logging middleware needs to be added to the application routes.

The host answers CORS for everything it serves, and an application route declares none of its own: routes passed through `routes`, including `fetchRoute` handlers and mounted package routes such as webhooks, and the host's own routes such as `/health`. Bundled native-client origins come from `SessionPolicy.nativeOrigins`, which identity's auth mount fills from the auth declaration; the host admits them on RPC, the RPC socket, auth and the browser error and trace routes, and answers them with bearer CORS everywhere. Browser sibling origins come from the `allow` list of the `origin` options an application gives identity's `betterAuthMount`, which the mount puts on `SessionPolicy.origin`; other foreign origins receive 403 on every preflight.

To let a separate frontend call HTTP RPC with the user's session cookie, declare its exact origin through identity's Better Auth mount:

```ts
import { Layer } from "effect";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

const mounted = yield* betterAuthMount(AppAuth, {
	origin: { allow: ["https://app.example.com", "https://www.example.com"], missing: "allow", sameOrigin: true },
});
return { routes: mounted.routes, sessions: Layer.succeed(SessionPolicy, mounted.sessions) } satisfies WebOptions;
```

Identity owns this list; the host uses it for transport admission and for CORS on everything it serves, including preflights, and the mount gives the same list to Better Auth's CSRF checks. Each listed origin receives its exact value in `Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials: true`. Wildcards and patterns are not expanded. Browser fetch calls must use `credentials: "include"`. Origins in `SessionPolicy.nativeOrigins` take precedence for bundled clients and keep their credential-free bearer behavior.

A listed origin's preflight is answered without running the handler, allowing `GET`, `HEAD`, `PUT`, `PATCH`, `POST` and `DELETE` and the headers the preflight asks for, so a route registered only for `GET` needs no `OPTIONS` route. A preflight from any other origin receives 403 without reaching the handler. An actual request from another origin, or without an `Origin`, reaches the handler with no CORS headers, so same-origin and server-to-server callers such as webhook senders are unaffected. An origin in `SessionPolicy.nativeOrigins` receives the same answers without `Access-Control-Allow-Credentials`, with `set-auth-token` exposed and the browser's cookie removed from the request.

Cookie SameSite and Secure settings remain the application's choice. Same-site HTTPS sibling subdomains can keep their current attributes; a frontend on another registrable domain needs Better Auth's `advanced.defaultCookieAttributes: { sameSite: "none", secure: true }` and an HTTPS API for cross-site cookies. Browser third-party-cookie restrictions still apply.

`assets` takes the options of Effect's static file server, with the built client's folder as `root`; the host decides the cache policy. For direct navigation to browser routes, use `{ root: "dist", spa: true }`. HTML files, including SPA fallbacks, default to `Cache-Control: no-store`, `Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY`. Fingerprinted assets default to `public, max-age=31536000, immutable`; other files use `no-cache`. A fingerprint is a dot- or hyphen-separated filename suffix before the extension with at least eight hexadecimal characters, or at least eight letters, digits, underscores or hyphens containing a digit or uppercase letter. HTML policy takes precedence over fingerprint detection, including custom HTML MIME types. HEAD, partial and conditional responses retain the selected file's policy.

When the root holds a `prerendered/manifest.json`, which `@shivaedev/build` writes for an application's [marketing pages](https://github.com/ShivaeDev/platform/tree/main/packages/build#prerendered-marketing-pages), `assets` serves each listed page at its path instead of the app shell. A page other than `/` goes to every visitor with `Cache-Control: public, no-cache` and the document's frame headers. The path `/` depends on the visitor:

- A request without a `Cookie` header gets the marketing home, and no session is looked up.
- A request with cookies goes through the session policy's provider, the same lookup RPC uses. With no session the visitor gets the marketing home; with a session, when the auth owner is unavailable, or when it has not answered within one second, the visitor gets the app shell, which checks again in the browser.

Both answers at `/` carry `Vary: Cookie`, and the marketing home there is `private, no-cache`. The build's own `/prerendered/...` paths answer 404, and a root without a manifest serves the app shell at every path as before. The build's list of those paths, `/prerendered.json`, is served like any other asset, with `Cache-Control: no-cache`, so a service worker that fetches it gets the current deploy's list.

The [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter) uses `assets` for its built client and `routes` for Better Auth at `/api/auth/*`, with provider-owned cookies and the host's RPC session middleware.

The listener uses `HOST` or `127.0.0.1`, uses `PORT` or 3000, and reads `DATABASE_URL`. Port 0 selects an ephemeral port. A missing or malformed setting stops the start with `WrongSetting`, which `NodeRuntime.runMain` logs as one line, such as `DATABASE_URL is not set` or `MAX_BODY_SIZE needs a finite number`. The line never holds the value. Other native Layer failures remain in the build error channel; missing application dependencies remain in the requirement type.

A host without a database can listen elsewhere: set `config.socketPath` of `appHost` to serve the application over a Unix socket instead of the default TCP listener. Also set `config.port` to serve the same routes on both listeners; `HttpServer.address` then reports the TCP address. With only `socketPath`, `PORT` does not enable TCP and `HttpServer.address` reports the public socket path. The parent directory must exist. The host publishes the socket with mode `0600`, replaces an unanswered stale socket at startup, refuses an already running listener, and removes its socket on shutdown. Startup uses a private staging directory and a sibling `.<socket-name>.starting` lock. If a process is forcibly killed during startup, remove that lock before restarting, after confirming no startup is still running.

Unix clients can call HTTP RPC and subscribe through WebSocket RPC over the same socket path. Unix requests use filesystem access for transport admission; session middleware and query read policies still apply. TCP keeps its loopback, origin and proxy checks.

RPC request bodies are limited to 1 MiB by default. Set `MAX_BODY_SIZE` to a byte count or set `maxBodySize` in the web options; both take a whole number of bytes from 1 to 2147483647. An oversized NDJSON body, fixed-length or chunked, returns a 4xx before any RPC handler runs. The same byte limit applies to each WebSocket RPC message, including binary messages and the combined payload of continuation frames. The limit is per message and the same for every RPC on the socket; no operation has a limit of its own. An oversized message closes the whole connection with code 1009 before any RPC in that message runs, so every call in flight on it fails; native Effect socket clients receive a typed `SocketError` with a `SocketCloseError` reason. The host logs one warning for each refusal with the limit and the RPC path, annotated as `rpc.maxBodySize` and `url.path`, and never any of the message's content. The limit includes bearer authentication frames. This limit applies to the host's RPC route.

For a native `HttpRouter` route outside RPC, an Effect handler reads the request body with `readBoundedBody` from [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme), which rejects oversized bodies with a typed 413 failure.

On TCP, ordinary POST RPC uses `localRpcGuard` from `@shivaedev/identity/server/adapters/local.ts`: it requires a loopback peer and Host, same-origin or absent Origin, and the NDJSON content type. The WebSocket upgrade uses the same loopback, origin and trusted-proxy checks without an HTTP body content type. Session lookup uses the upgrade's transport headers; RPC message headers cannot replace its cookie or Origin. A socket stays open when its session ends; later protected calls on it use the same session checks. Automatic live subscriptions reload the session before each hint, end with typed `Unauthorized` when it is gone, and use its current roles and grants for the query policy and any pushed query result. A policy denial keeps an established subscription open; delivery resumes on the next authorized hint. POST RPC refuses `$changes` subscriptions with the contract’s typed `WebSocketRequired` error and a message saying they need the WebSocket protocol. The host applies `RequestTracing` last to every served RPC, including loopback RPC, so it wraps authentication and handlers without a per-contract tracing declaration. Existing tracing declarations run once at that outermost boundary. With a session policy, contracts declare `Authenticated` and `MaybeAuthenticated` as needed; the host supplies their implementations. `webHost` supplies `AuthenticatedUser` too; on `appHost`, merge `authenticatedUserLayer()` from `@shivaedev/identity/server/session.ts` beside the handlers. Declared errors retain their Schema types. Applications still own resource authorization. Every served handler, every `contract()` operation and its `$changes` subscription included, runs inside the host's one RPC boundary, so a defect or an undeclared failure answers `InternalServerError` and a retryable one answers `ServiceUnavailable`, in the `wording` given to `appModules`, for a read and a live rerun alike. An application that serves through `appHost` or `hostRpcRoutes` without `appModules` provides `BoundaryWording` from `@shivaedev/errors/BoundaryWording.ts` into its handlers, as `handlers.pipe(Layer.provide(Layer.succeed(BoundaryWording, { message, unavailable })))`: the boundary reads the wording from the handlers' own context, so a wording merged beside them is never read. Build hand-written handlers with `rpcHandlers(group, handlers)` from `rpcHandlers.ts` in place of the group's `toLayer`, returning a plain object instead of `group.of(...)`; Quality reports a native `toLayer`. Like MCP's `toolHandlers`, its handlers may fail with anything, a `SqlError` included, because the boundary answers every failure they leave undeclared. The cause reaches the error reporter, never the client. A native RPC whose error schema cannot carry `InternalServerError` cannot encode that answer, so its client receives an encode failure that carries none of the cause, and the host reports both.

Native clients that cannot set upgrade headers use `makeClient`'s `bearerToken` option from `@shivaedev/contract/makeClient.ts`. On session hosts, `GET /rpc?auth=frame` requires a first text frame shaped as `{"_tag":"Authenticate","token":"<credential>"}` within five seconds, with at most 8192 characters. The host consumes that frame before starting native RPC and supplies its bearer as the socket's transport Authorization header. The existing session provider, identity middleware, Origin policy and query read policies apply to every call and live read. RPC message headers cannot replace the authenticated credential. Bearer admission and the WebView Origin both come from the auth declaration's `nativeOrigins`, through the mount's `sessions`. A long-lived bearer is never placed in a URL.

A malformed, oversized or missing first frame closes the socket with code 1008 and reason `Authentication required`. The credential in a readable frame is checked by the guard of each call and live query, as a cookie is, so an ended session answers `Unauthorized` and the app asks its person to sign in. The host never closes an open socket because its session ended.

Every response from the host's native RPC endpoint carries `Cache-Control: private, no-store`, including mixed public and authenticated batches, typed failures, transport rejections, body-read failures and streams. The host sets this at the outer response boundary without inspecting batch contents.

For local tools, use `policy: "loopback"` with contracts that do not use session middleware to serve RPC without a session provider. The same TCP guard applies. This policy does not use `TRUSTED_PROXY`. Set `rpcPath` to choose another native RPC route; `/rpc` remains the default.

Import `appHost` from `@shivaedev/server/appHost.ts` to host an app without a database. This form creates no SQL pool and reads no `DATABASE_URL`; `AppHttpHostOptions` describes it. A service that needs SQL still requires a SQL Layer.

`webHost` announces the release of its deployment, `RAILWAY_GIT_COMMIT_SHA`, over the native RPC socket; `config.buildVersion` sets it on `appHost`. `platform.hostVersion.watch` sends that opaque string when subscribed and stays open; a reconnected subscriber receives the replacement host's release. Without a release the stream stays silent. Embed the same value in the browser bundle and use React's `deployUpdate` controller to expose a superseded bundle without polling health. The application supplies reload wording and confirmation.

The host serves unauthenticated `GET /health`. It queries its SQL client on each request and returns `200` only when the query succeeds within two seconds; a missing SQL client, query failure or timeout returns `503`. Both responses have `Cache-Control: no-store`; the 200 has an empty body and the 503 an `application/problem+json` problem without detail. This route also works when the SQL client comes from the `services` Layer of an `appHost`. Use it for database readiness checks.

The web server reads the ledger as it starts and fails with native `MigrationError` (`kind: "BadState"`) if any required migration ID or name is missing or a schema component is pending; it runs no migration and creates no ledger. Later ledger entries are allowed for rolling deployments. The worker re-reads the ledger and every registered component every second until all are current, then starts the application, and fails with the same error once five minutes pass while still behind. If its first check finds pending work, Effect’s logger emits `Waiting for database migrations` at info, then `Still waiting for database migrations` every 30 seconds. These lines carry `pendingMigrations` (ID and name) and `pendingComponents` (name and detail) annotations. A later successful check logs `Database migrations current` once; timeout logs `Timed out waiting for database migrations` with the pending annotations before failing. An initially current schema emits none of these lines. The host adds no connection details or secrets to these diagnostics. `migrateApp` applies pending ledger migrations with a five-second lock timeout, then applies schema components outside the ledger transaction.

A module passes `migrations.components` beside `loader` for storage managed by another engine. For pg-boss, register `pgBossSchema({ schema: "app_jobs" })` from `@shivaedev/jobs/server/schema.ts`, and give `pgBossLayer` the same schema. The web server and the worker use the same `MigrationError` readout for pending ledger IDs and component names and details, including pg-boss’s installed and required versions.

The host provides the `effect/crypto` services of `NodeCrypto.layer` from `@effect/platform-node`, such as `SecureRandom` and `Digest`, to preflight, the `web` Effect, application services and handlers. It also provides `ColumnKey` from `@shivaedev/sql/ColumnKey.ts`, which reads `COLUMN_ENCRYPTION_KEY` when the host builds a repository whose model has a field marked `encrypted`: such a host dies at startup with `ColumnKeyError` when the key is missing or malformed, and a host without encrypted fields needs no key. `workerHost` provides the same services and refuses to start the same way. See [Fields encrypted at rest](https://github.com/ShivaeDev/platform/tree/main/packages/sql#fields-encrypted-at-rest). Generate invite codes and tokens through `SecureRandom`; see the [secure invite code example](https://github.com/ShivaeDev/platform/blob/main/docs/framework/README.md#secure-invite-codes-and-tokens). Use `Random` for non-secure choices.

The `preflight` Layer of a description is built before the web server or the worker opens the database. Use it to validate configuration such as app IDs, keys and invite lists. Its errors stay in the returned Layer's typed error channel, its requirements other than `Crypto` remain external requirements, and its services are available to everything the host builds later as well as to callers of the host Layer. Preflight resources close with the host scope. `migrateApp` does not build it.

Preflight logs pass through the host's redaction, including logged failure causes and annotations. The original typed failure remains available to callers. During preflight the policy holds the built-in credential-shaped name rules and `sensitiveKeys`, because the schemas of the application are not read yet. Ordinary startup messages and annotations remain intact.

The `web` Effect runs in the host scope with SQL, Reactivity, `LiveServer` from `@shivaedev/contract/live-server/service.ts`, the services of the modules and the host's repository model collector available, so a service that it builds itself with `Layer.build` reports its owned models and sensitive fields to the host that serves and masks them. The logs it writes are masked, and so are the logs of a fiber it forks or of a service that keeps the context it captured there, for the life of the process. From its first line the policy holds the built-in credential-shaped name rules and `sensitiveKeys`, and it adds the field names of each model as its repositories declare it; the RPC schemas' names apply once the Effect returns.

Construct Better Auth inside `web`, since its constructor starts schema validation. Keep validation enabled so a current migration ledger with missing auth columns still reports drift.

Railway tracing is the default error and trace destination. The starter enables tracing for both services in `.railway/railway.ts`; Railway injects the endpoint, authentication headers and service identity. `webHost` and `workerHost` export through the redacting Effect OTLP/HTTP pipeline. Leave exporter endpoints unset on Railway so its injected configuration takes effect. Outside development mode, without an endpoint, no exporter or export loop is built, even when service metadata is set. The `http/protobuf` default follows the [OpenTelemetry recommendation](https://opentelemetry.io/docs/specs/otel/protocol/exporter/#specify-protocol); unsupported protocols, including `grpc`, fail startup with a `WrongSetting` naming the supported ones. Header and resource-attribute values are `key=value` pairs with URL-encoded values. Configuration is read through Effect Config.

The supported tracing variables and defaults are:

| Variable                             | Default                                         | Meaning                                                              |
| ------------------------------------ | ----------------------------------------------- | -------------------------------------------------------------------- |
| `OTEL_EXPORTER_OTLP_ENDPOINT`        | Unset                                           | Collector base URL.                                                  |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` | Base URL plus `/v1/traces`                      | Complete traces URL; takes precedence.                               |
| `OTEL_EXPORTER_OTLP_PROTOCOL`        | `http/protobuf`                                 | `http/protobuf` or `http/json`.                                      |
| `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` | General protocol                                | Overrides the protocol for traces.                                   |
| `OTEL_EXPORTER_OTLP_HEADERS`         | Empty                                           | Comma-separated exporter headers.                                    |
| `OTEL_SERVICE_NAME`                  | Resource `service.name`, then `unknown_service` | Service name.                                                        |
| `OTEL_SERVICE_VERSION`               | Resource `service.version`, otherwise unset     | Service version.                                                     |
| `OTEL_RESOURCE_ATTRIBUTES`           | Empty                                           | Comma-separated resource attributes.                                 |
| `OTEL_EXPORTER_OTLP_TIMEOUT`         | `10000` ms                                      | Timeout for each HTTP export attempt.                                |
| `OTEL_EXPORTER_OTLP_TRACES_TIMEOUT`  | General timeout                                 | Overrides the request timeout for traces.                            |
| `OTEL_BSP_SCHEDULE_DELAY`            | `5000` ms                                       | Effect tracer's batch export interval.                               |
| `OTEL_BSP_MAX_EXPORT_BATCH_SIZE`     | `1000` spans                                    | Effect tracer's batch-size trigger.                                  |
| `OTEL_BSP_EXPORT_TIMEOUT`            | `3000` ms                                       | Effect tracer's shutdown flush bound, capped at the request timeout. |

Timeouts fail through the HTTP client's typed transport-error channel and use the same warning path as other transport failures. Effect retains its native retry policy; the request timeout applies to each attempt. The batch defaults follow Effect's `OtlpTracer.layer`. Its options cannot express a separate batch-operation deadline or a queue capacity, so `OTEL_BSP_EXPORT_TIMEOUT` controls shutdown only and `OTEL_BSP_MAX_QUEUE_SIZE` is unsupported. Other `OTEL_BSP_*` variables are unsupported.

For existing Railway services, enable manual tracing per service and environment, then redeploy. The starter does this through `tracing: { enabled: true, autoInstrumentation: false }` in its infrastructure configuration (it needs a Railway CLI that supports the `tracing` setting). Railway documents that it injects the `OTEL_*` variables, including `OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`, only when the app sets no endpoint of its own. The framework exports through Effect's own `effect/observability` OTLP tracer; eBPF auto-instrumentation is outside this path. `webHost` and `workerHost` export through this pipeline themselves. For a process composed without either, such as a worker built on `appDatabase` alone, provide `otlpTracing` from `@shivaedev/server/otlpTracing.ts` to its application Layer; it masks only the built-in name rules unless `RedactionPolicy` supplies a wider policy. Railway accepts traces only: logs become `effect.log` spans with a `log` event, and Effect `ErrorReporter` reports become failed `effect.error` spans with exception events. Both use the same exporter and redaction as application spans; no OTLP logs endpoint is used. Exported diagnostic annotations mask the entire `rpc.payload`, since a request value can repeat a sensitive error field under a public payload key. The exporter batches ended Effect spans and flushes during scoped shutdown with a three-second bound by default. When it exports, the context the host is built into carries the exporter's `OtlpExporter.Flusher` from `effect/observability`, so a test can flush the running host's spans instead of shortening `OTEL_BSP_SCHEDULE_DELAY` or closing the host; test-story's `otlpReceiver` does this with `receiver.flushHost` provided that context. The first failed export logs a warning with the collector status and redacted response body, or the transport failure kind when no response arrives. Repeated failures stay quiet until a successful export. Collector connection failures and HTTP errors leave requests, jobs and shutdown successful.

Every host mounts `POST /_platform/errors`. Mount `useBrowserErrors` from `@shivaedev/react/client/adapters/useBrowserErrors.ts` once in the root component to forward uncaught browser errors and unhandled rejections, including before sign-in. The route accepts `{ kind: "error" | "unhandledrejection", message, stack?, url }`, returns 202, and reports through the server redaction and `ErrorReporter` pipeline at Error severity. Quoted literals in browser messages and stacks are masked before reporting; diagnostic text and stack frames remain readable. It accepts at most 20 reports per minute per client IP per process, returning 429 afterwards. Railway's `x-real-ip` is used only from a configured trusted proxy; otherwise the socket peer identifies the client. Origins other than the host's own and those in `SessionPolicy.nativeOrigins` return 403. Invalid JSON or reports over 16 KiB return 400. Every refusal the host answers outside RPC, here and on the browser trace route, the RPC and auth preflights and `/health`, carries an RFC 9457 `application/problem+json` body built by `problemDetails` from `@shivaedev/errors/problemDetails.ts`: a request rejection states its reason in `detail`, and a server failure such as a session-provider outage carries no detail. Limits reset with the process and are independent across replicas.

Each accepted report writes one Error log with the masked message and stack, including when OTLP export is off. A report of a signed-in person adds `user.id` to that log line, the HTTP span and the error report; a report without a session, or one that arrives while the session provider is unavailable, is recorded without a name. The lookup uses the host's session and origin policy. A page from a native origin is signed in when its report carries the bearer credential, which [`useBrowserErrors` sends](https://github.com/ShivaeDev/platform/tree/main/packages/react#name-the-host-of-a-native-shell).

The browser exports its spans through the host's own origin, so the browser bundle needs neither the collector's credentials nor a cross-origin collector. Every host mounts `POST /_platform/otlp/v1/traces` and forwards each export with Effect's `OtlpProxy` to the trace endpoint and `OTEL_EXPORTER_OTLP_HEADERS` the server's own export uses. `OtlpProxy` forwards bodies unchanged, so the host first decodes the export as OTLP JSON, masks sensitive attributes and URL credentials in resource, span, event and link attributes and the span status message with `RedactionPolicy`, and forwards only the fields it decoded. A protobuf export is refused with 415 because the host would forward it unread, a body that is not an OTLP trace request with 400, and a body over 512 KiB with 413. Without an OTLP endpoint the route still applies the same origin and rate checks, then answers 204 and drops the export, so a browser tracer needs no switch for environments that do not export. In the browser, add `browserTracing` from `@shivaedev/react/client/adapters/browserTracing.ts`, which exports to the path `BROWSER_TRACES_PATH` from `@shivaedev/contract/browserTraces.ts` names.

Each forwarded export is an HTTP request to the host, so the host also records a server span for it.

With `NODE_ENV=development` and no OTLP endpoint, the hosts and `otlpTracing` record to `node_modules/.cache/@shivaedev/server/traces.db` in the working directory using Node's SQLite support, so the store stays out of Git through the ignore entry the application already has for `node_modules`. `runDevelopment` sets this mode for its child processes. A working directory without a `node_modules` folder gets none: each start then records to a new folder in the system's temporary directory, and a log line names the file. Set `PLATFORM_TRACE_STORE` to choose another file and `PLATFORM_TRACE_INDEXED_ATTRIBUTES=orderId,projectId` to index application attributes. Indexed values use the same redaction as the stored spans. An explicit OTLP endpoint takes precedence; other modes without an endpoint keep export disabled.

Records flush every second on a live maintenance clock and when their scope closes. Application clock jumps do not replay flush intervals. The store retains the latest five completed recorder runs, deleting older spans, logs and attribute indexes when a recorder closes. Active recorders remain writable until their scopes close.

An application's web and worker processes share one store. A write that finds the store held by another writer, such as the other process or a SQLite viewer with an open transaction, waits for it on the maintenance clock for a little over a second. If the store is still held, the recorder drops that batch and logs one warning that names the file and the number of spans it dropped; later drops stay quiet until a write succeeds. Requests and shutdown go on either way. Logs use the existing `effect.log` diagnostic spans; the `logs` view exposes their parent span ID and trace ID. Open the file with any SQLite viewer, or inspect it directly:

```sh
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT name, trace_id, span_id, data FROM spans ORDER BY started_at_millis DESC LIMIT 20"
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT trace_id, span_id, data FROM logs ORDER BY at_millis DESC LIMIT 20"
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT span_id FROM span_attributes WHERE key = 'orderId' AND value = 'order-42'"
```

For explicit composition, provide `localTracing({ path, indexedAttributes, clock })` from `@shivaedev/server/localTracing.ts` to the application's Layer. All options are optional, and `path` defaults to the same store. The recorder writes its pending spans every second and keeps the five latest finished runs. Supply a native `clock` to control flush timing and the wait for a held store in stories; span timestamps still follow the application clock. It reads `SecureRandom` from Effect's environment for the id of each run, which the development configuration provides from `SecureRandom.layerWebCrypto`. It uses `RedactionPolicy`, including host schema sensitivity, and preserves the application's installed tracer and console loggers. Local recording and OTLP export are alternative sinks; compose one per application scope.

Exported HTTP server spans use `{method} {route}` with `http.route` for matched RPC and router paths, including parameter templates; unmatched requests use the method alone. Their `url.path` and `url.full` show the matched route instead of the path, and a page, a wildcard route or a request no route matches shows its path with each identifier segment as `:id`, as `maskedPath` from `@shivaedev/errors/maskedPath.ts` decides, so `/orders/12345/items` is traced as `/orders/:id/items`. Every span recorded while serving a request masks that request's path, in its raw and decoded forms, wherever its name, attributes, events, status or exception events repeat it, and a request target no URL parser reads is masked whole: the host masks each value as the request's fiber records it, so a log, child span or failure shows the path masked however the spans are batched for export. Text that names other paths, or the request's ids on their own, is not masked this way. Address attributes (`url.full`, `url.path`, `http.target`, `http.url`) show their ids masked on every span and span event, including spans recorded outside a request such as the browser's. Logs and error reports made while serving a request show its path the same way, such as an `HttpServerError`'s address. A server span keeps `client.address` only when it is a loopback address or the trusted proxy, since otherwise it is the visitor's own. A browser error report's page address, and the addresses on browser spans, are masked the same way. An RPC's payload reaches a log or an exported trace only as `<redacted>`, in the failure log, on its log span and on the RPC's own span, while the local developer trace store masks it field by field, because its fields repeat what the visitor typed under names no policy can know. A browser span event's quoted text is masked like a browser error report's message. `appHost` continues incoming W3C `traceparent` context in RPC handling, including one sent by an edge proxy, whether or not an exporter is configured.

Before the export writes JSON or protobuf, it applies sensitive-key and credential-text redaction to span attributes, events, links, error details and resource attributes. Credential text includes JWTs, Bearer/Basic credentials, sensitive assignments including bare `sig=...` anywhere in text (with or without `?`), and complete PEM private-key blocks through their matching END marker, including RSA, EC, OPENSSH and encrypted private keys. Matches become `<redacted>`. `sig` uses the shared sensitive-key policy for attributes and text. URL query values, fragments and user information are also redacted. Exporter headers stay in the collector request, outside the spans. Applications must still avoid placing secrets in span names, free text or custom attributes.

Set `database.maxConnections` in the description to bound the PostgreSQL pool. The host composes sql's [`postgresLayer`](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#one-postgresql-pool-per-application), exposing the native `PgPool` service alongside `PgClient` and `SqlClient`. Application services that need raw connections read `PgPool` from `@effect/sql-pg/PgPool`; reservations share the client's connection budget. The change listener reserves one connection; when transactions hold the remaining connections, another query waits until a transaction releases its connection. A daemon with long-lived RPC streams can use `config.disablePreemptiveShutdown: true` on `appHost` so scope closure interrupts an active HTTP RPC stream and runs its finalizer before host disposal completes, without waiting for Node's preemptive graceful-shutdown timeout. Omitting it keeps Node's native graceful-shutdown default.

A query connection lives for ten minutes at most and closes after one idle minute. Lifetime expiry replaces it on its next checkout, allowing active queries and transactions to finish. The reserved change listener stays connected past that lifetime. No PostgreSQL `idle_session_timeout` is set: an idle LISTEN session must stay alive.

Database pool maintenance, worker-release coordination and change-listener heartbeats, deadlines and retries use the live clock. A story can advance its application clock by days while the host and job worker keep running; handlers and jobs still see the advanced application time. For stories about database lifecycle timers, pass the story's native `Clock.Clock` service as `config.clock` on `appDatabase`. This option applies to worker-release timers and both application and separate listener pools; it does not change the application clock or migration wait timers.

To pass worker-release time in a story, build `hostTime()` from `@shivaedev/test-kits/host/time.ts` under a native `TestClock`, then provide its `layer` to the host that runs the workers. `timePasses(duration)` advances that clock, writes the worker's lease heartbeat at the new time and waits for its release check. Production leases retain PostgreSQL's wall clock. Give separate worker processes the same starting timestamp. When an old worker drains a deliberately held job, advance it with `{ poll: false }` to write its heartbeat without waiting for the drain, then advance the replacement normally. After killing a worker, advance only the replacement; the crashed lease then expires on story time.

For a deployment behind a proxy, set `HOST=0.0.0.0` and `TRUSTED_PROXY` to a comma-separated list of proxy peer IPs or CIDR ranges (IPv4 or IPv6). Only matching peers may supply `X-Forwarded-Host` and `X-Forwarded-Proto` (`http` or `https`) for the guard's same-origin check; the proxy must overwrite both headers and preserve Origin. IPv4-mapped IPv6 peers match their IPv4 address. A session host bound to a non-loopback address refuses to boot without `TRUSTED_PROXY`, with a typed `TrustedProxyRequired` error from `@shivaedev/server/TrustedProxyRequired.ts` naming that setting and how to supply proxy peer addresses or CIDR ranges. Local loopback hosts keep working without proxy trust; `policy: "loopback"` does not use proxy trust. Malformed addresses or ranges fail `appHost` startup with a typed `ConfigError`. The starter's Railway deployment works out of the box: its web configuration supplies `TRUSTED_PROXY=100.64.0.0/10` and `AUTH_CLIENT_IP_HEADER=x-real-ip`, so matching peers supply forwarded client IPs for auth and the HTTPS authority for RPC origin checks. Set `PUBLIC_URL` to the app's HTTPS URL for secure session cookies. NDJSON and the application's session Origin policy still apply. See the [deployment quickstart](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md#deploy).

Better Auth's mount follows the same `HostClientAddress` as the host, so inside the host the Railway settings above (`AUTH_CLIENT_IP_HEADER=x-real-ip` with `TRUSTED_PROXY=100.64.0.0/10`, as `@shivaedev/deploy`'s `webService` sets them) choose its client address too: it reads `X-Real-IP` and ignores spoofed `X-Forwarded-For`. A mount served by its own `HttpServer` provides `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` with the same `trustedProxy` and `clientIpHeader`, and `HttpIncomingMessage.MaxBodySize`.

A host given an RPC group directly, rather than the `appModules` result, takes handlers for that group: build them with `rpcHandlers(Api.application, ...)` from `@shivaedev/server/rpcHandlers.ts`, given a handler object or an Effect that builds one, then pass the full `Api` to the host and client. `Api.application` is the native RPC group without the reserved `$changes` stream; the host supplies that handler. The explicit `Api.omit("<namespace>.$changes")` form also works.

The listener keeps one connection of the application pool, so `DATABASE_URL` must be a direct or session-mode connection, not a transaction pooler. Startup waits for the listener to receive its own heartbeat. A timeout fails the host with `PostgresListenerError` from `@shivaedev/sql/PostgresListenerError.ts`, naming the setting that holds the URL. Fix the URL before restarting; a startup timeout does not fall back to periodic reconnects. Established listeners retain their reconnect and Resync behavior.

The web server and the worker enable PostgreSQL change delivery and serve each contract's reserved change stream under its middleware. After a command handler succeeds, its declared invalidation keys publish without repeating keys already announced by repository commits. The handler keeps ownership of its transactions and error mapping. The channel follows from `APP_NAME` or the database's name, so both processes use the same one. See [commit-bound changes](https://github.com/ShivaeDev/platform/blob/main/docs/framework/changes.md) for the details and limits.

### Send other hosts to the public origin

When the application answers on more than one host, such as `example.com` beside `www.example.com`, list the others as `aliasHosts` in the web options:

```ts
return { aliasHosts: ["example.com"], routes, sessions } satisfies WebOptions;
```

A request for an alias host gets a permanent redirect (308, which keeps the method and body) to the same path and query on `PUBLIC_URL`, so the app never runs on a second origin: no page, RPC call or sign-in is served there. Each entry is a bare lowercase host name; one with a scheme, a port, a path or capitals fails startup with `InvalidAliasHost`. A host with one trailing dot, such as `example.com.`, is the same host. The host reads the alias from `X-Forwarded-Host` only when the peer matches `TRUSTED_PROXY`, taking its first value when the proxy lists several, and from `Host` otherwise. Only the request's path and query are carried over, so an address such as `//elsewhere.example` stays on the public origin. `PUBLIC_URL`'s own host is never treated as an alias, so the same list works in every deployment.

Paths under `/.well-known/` are answered on the alias itself, because password managers and Apple read files such as `assetlinks.json` and `apple-app-site-association` from the host they ask and follow no redirect. The application's own routes and static files there answer as usual, and a missing one is not found: the SPA's page is never served in its place.

### Request diagnostics

Tracing logs declared failures with `RPC failure` and their tag, and defects with `RPC defect`. Interrupt-only causes emit `RPC interrupted` at debug instead, with `rpc.method`, `requestId`, the `rpc.duration` log span and the same redacted payload. The RPC trace span carries `rpc.interrupted: true`; Effect exports interruption with an unset span status. Completed and failed RPCs receive no interruption marker. The diagnostic payload masks nested credential-shaped keys and Effect `Redacted` values. Credential-shaped strings, such as bearer tokens, URL passwords and sensitive `key=value` text, are masked too. Strings retain at most 2,048 characters before a truncation marker; collections retain at most 50 entries with a marker for the remainder, and binary values become size summaries.

The host derives sensitive field names from the served RPC group's payload, success, error, defect and middleware error schemas, including nested schemas and the elements a streaming RPC such as `$changes` delivers. Use `Schema.Redacted(...)`, `Schema.RedactedFromValue(...)`, or annotate a field with `sensitive: true`. The host applies each RPC's schema-derived names to that RPC's diagnostics and failures, even when a diagnostic contains an unwrapped value. A defined module's success comes from its generated wire, which restates a plain object's fields without annotations but imports an exported Schema class that `run` returns, so the class's marks count for every RPC whose success carries it, its module's `$changes` included, and a restated field never counts as public. Decode a raw read, such as a `readSql` aggregate or join, with an exported Schema class and mark its fields there. A name the class marks is also masked in that RPC's failures sent to the browser, so a declared rejection that must show the value uses a different field name. A module's `$changes` carries every query's success, so through a live subscription every query's rejections lose that field, while a direct call of a query whose own success does not carry the class answers it whole. Every repository built while the host starts, through `makeRepository`, declares its model to that host, including one that a deferred `application` Effect builds itself with `Layer.build`, and the names of the model's sensitive fields apply to every RPC and every diagnostic like `sensitiveKeys`, before the host serves its first request. A repository made inside a handler declares its model only when it runs, after the RPC failure masks are compiled; build repositories in Layers. The host also collects each model whose field is marked with `owner` from `@shivaedev/sql/owner.ts`, through sql's `collectRepositoryModels`, from the same repositories, and an operation it serves reads them with their tables and owner columns through `(yield* RepositoryModels).owned`. Keep `sensitiveKeys` for values that only jobs handle or third parties produce, which neither a repository model nor a returned class describes. Application-wide keys configured below apply to every RPC. Add other exact, case-sensitive names once in `sensitiveKeys`:

```ts
import { Schema } from "effect";

const Contact = Schema.Struct({
	deliveryAddress: Schema.String.annotate({ sensitive: true }),
	recoveryCode: Schema.RedactedFromValue(Schema.String),
});
```

Different methods can use `state` privately and publicly in the same group. Within one method, logs and traces do not retain schema identity, so startup refuses a sensitive field name that also appears as public data in that method's payload, success, error, defect or middleware error schemas. The error names both schema paths, including nested fields and encoded names. Rename one field or give both fields the same sensitivity before starting the host. Model names and a module's generated success take no part in this check; a module's payload can mark a name sensitive that its generated success also names. This prevents redaction of a public literal-union failure field from breaking native client decoding.

Use `Contact` in `Api`'s RPC schemas. A `sensitive: true` annotation also applies to a checked schema, such as `Schema.String.check(Schema.isMinLength(1)).annotate({ sensitive: true })`, and to checks or groups nested inside other check groups. Values under the declared names become `<redacted>` in host log messages and annotations, failure and defect payloads sent to RPC clients, causes passed to installed error reporters, and exported trace attributes, events, links and resource attributes. Nested structured values follow the same policy before trace serialization. A field containing sensitive array items or record values is masked as a whole. `Schema.encodeKeys` and other schema encoders carry sensitivity to their declared output names. The host propagates encoded names and enclosing-field protection within each schema until its key set stops growing, then combines the policies for that method. Sensitivity is checked throughout each transformation's source subtree, including fields named in `sensitiveKeys`. Policy derivation does not execute encoder callbacks: their field provenance is unknown, so every declared output field of a sensitive source is treated as sensitive, also one that is otherwise public. When a sensitive source encodes to a scalar, its enclosing field is masked as a whole. Native RPC protocol tags remain intact. An `Error` retains its message, stack and cause in redacted form. If `message` or `name` is sensitive, its stack is masked too. Successful RPC responses retain their application data. Error schemas consumed by native clients must accept the redaction marker for sensitive fields; a constrained string, numeric or collection field may otherwise fail client decoding after masking.

A sensitive error encoded to a top-level scalar or record has no fixed output field name to mask. The host replaces that entire failure value with `<redacted>`. This decision follows each RPC schema, so other methods' failures and successful results retain their application data. Client wire-error schemas must accept the string marker in place of that error. Wire masking preserves public collection entries, deeply nested values and long text; diagnostic collection, depth and string limits apply to logs and diagnostic copies, not client failure data.

Diagnostic failure, defect and interruption reasons are rebuilt with sanitized annotations. When `stack` is sensitive, native `Cause.StackTrace` and `Cause.InterruptorStackTrace` annotations are omitted before reporters or trace exporters receive the cause. Other annotations and interruption identities are preserved. Public native stack frames keep callable stack suppliers and valid parent links; a truncated parent chain ends with `undefined` so reporters and trace exporters can still format it.

The shared errors policy also masks `db.user`, `db.user.name` and `db.connection_string` in logs, error reports and exported traces. It matches field names, not arbitrary occurrences of their values in prose. Free text uses credential-shaped string, key-assignment and URL rules; it does not scan for personal data. Keep sensitive values out of ordinary prose and span names.

For native RPC serialization, `yield* schemaSensitiveKeys(group, extraKeys)` from `@shivaedev/errors/schemaSensitiveKeys.ts` obtains a key predicate with `forRpc(tag)` and `maskFailure(tag: string | undefined, reason: "Fail" | "Die")`. The Effect can fail with `SensitiveFieldConflict` from `@shivaedev/errors/schemaFieldScope.ts`; the host reports this typed failure during Layer startup, with every conflicting field in the group in its `conflicts` array and message. Each entry contains `field`, `publicSchema` and `sensitiveSchema`. Within an Effect that provides `RpcSerialization`, call `yield* redactingRpcSerialization(sensitive)`. The serializer correlates request tags and response IDs, including batches, and uses the validated schema policy to mask failures within their declared wire shapes. Incompatible masks fail policy definition with `InvalidRedactionMask` from `@shivaedev/errors/wireMask.ts`, before the host listens; supply a constant `redactionMask` annotation on a constrained sensitive schema when its generic mask cannot decode. Unassociated defects use the conservative policy across the host's defect schemas.

The masking primitives, `redact`, `redactWire`, `redactRecord`, `redactText`, `redactUrl`, `redactCause`, `schemaSensitiveKeys` and `isSensitiveKey`, live in [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme).

For a native RPC server composed without `appHost`, `requestTracingLayer({ sensitive })` from `@shivaedev/identity/server/tracing.ts` accepts a key predicate; `isSensitiveKey` from `@shivaedev/errors/sensitive.ts` supplies the default credential rules. `redactingErrorReporter(reporter, sensitive?)` from `@shivaedev/errors/redactCause.ts` wraps an Effect error reporter and passes it redacted failure and defect causes while preserving reporting hints such as severity and redacted attributes.

### Fetch API routes

`fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` exists only to mount a library's Fetch API handler, a `(request: Request) => Promise<Response>`, as a native route. A handler written in Effect is a native `HttpRouter` route instead, and reads its body with `readBoundedBody` from `@shivaedev/http/server/boundedBody.ts`, as [the http guide](https://github.com/ShivaeDev/platform/tree/main/packages/http#read-a-request-body) shows.

```ts
import { Effect } from "effect";
import { HttpRouter } from "effect/http";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";

const webhooks = HttpRouter.add(
	"POST",
	"/hooks/*",
	fetchRoute((request) => Effect.promise(() => hooks.handler(request))),
);
```

`hooks.handler` is the library's Fetch handler. The callback receives the Fetch `Request` and, as its second argument, the `ClientAddress` that `@shivaedev/http` resolves for it. Inside the host's `routes`, the request body is bounded by the host's `maxBodySize` and answers 413 beyond it, and the client address follows the host's `TRUSTED_PROXY` and `AUTH_CLIENT_IP_HEADER`, the same settings Better Auth's client IP uses: an untrusted peer's `forwarded`, `x-forwarded-for` and `x-real-ip` headers and the configured header are removed before the handler sees the request, and a trusted proxy's configured header, `x-forwarded-for` by default, yields the rightmost untrusted hop as a `forwarded` address. Browser error and trace reports are rate limited per client address resolved the same way. Interrupting the route, such as when the client disconnects, aborts `request.signal`, so a `fetch` the handler passed that signal to stops too.

### Calling outside APIs

Use Effect's HTTP client with the client and bounded body helpers of [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme).

### A native RPC host of your own

A native RPC host serves what `appHost` serves through two pieces. `yield* servedGroup(group, websocket)` from `@shivaedev/server/servedGroup.ts` returns the `group` to serve, with the read policy guard and the command guard in place, and the `guards` Layer to provide: a host with `websocket: false` refuses `$changes` calls with `WebSocketRequired`, as `appHost`'s HTTP route does. `servedHandlers(group, handlers, buildVersion?)` from `@shivaedev/server/servedHandlers.ts` adds the group's change stream, the host version and live sync to the application's handlers; the change stream depends on the ordinary handlers because a subscription runs the authorized query to produce its first result. A command announces what it changed only where the host provides both `Reactivity` and `LiveServer`. `appHost` composes all of it itself.

### PostgreSQL server settings

Declare them once as `database.settings` of the description. Without the field the server's settings stay as they are. The declaration uses PostgreSQL names and string values, separate from the size of the app's own pool.

```ts
export const app = {
	database: {
		settings: {
			shared_buffers: "32MB",
			max_connections: "50",
			jit: "off",
			idle_in_transaction_session_timeout: "10min",
		},
	},
	modules,
} satisfies AppDescription;
```

The host applies the declaration only inside a Railway deployment, detected by the nonempty `RAILWAY_REPLICA_ID` that Railway supplies to each deployed replica ([Railway variables](https://docs.railway.com/reference/variables)). It writes the declared values before the first migration runs, outside any migration transaction. `railway run` service variables alone do not enable settings; a replica ID is required. Destination port 55432 is always excluded, even with every Railway variable set, so local stories, test-sql, `pnpm dev` and scripts cannot change the shared development server. Keep one declaration in the app; hosts delegate this decision to SQL’s applier.

SQL's [settings applier](https://github.com/ShivaeDev/platform/tree/main/packages/sql#postgresql-server-settings) reads `pg_settings` and writes with `ALTER SYSTEM SET` only the values that differ from the live ones. Numeric, memory, time and boolean values compare by meaning, so a declared `1s` matches a live `1000 ms` and leaves the cluster untouched. After a write it reloads the configuration, so a setting that needs no restart takes its new live value. Startup logs each written setting that awaits a PostgreSQL restart with the value it will take. In this example, `shared_buffers` and `max_connections` wait for the next PostgreSQL redeploy or image update. `idle_in_transaction_session_timeout` ends sessions left in an open transaction without terminating idle LISTEN connections.

Railway's template connects as the `postgres` superuser. Its wrapper appends `max_connections = 500` only when no such line exists in `postgresql.auto.conf`, so an `ALTER SYSTEM` value survives a restart. On a non-superuser deployment, or a refused setting, the host warns with the setting name, live value and wanted value and continues starting. The database operator must apply settings the app cannot change. Server settings apply to the entire PostgreSQL cluster; all apps sharing it must agree on the declaration.

### API

Import the module that defines the name; there is no package-root entry. Paths below follow `@shivaedev/server/`.

| Module                                                                          | Names and purpose                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppDescription.ts`, `WebOptions.ts`                                            | `AppDescription`, `WebOptions`: what an app is made of, and what only its web server has.                                                                                                                                                   |
| `webHost.ts`, `workerHost.ts`                                                   | `webHost(app, web)`, `workerHost(app)`: the two processes of an app, as Layers.                                                                                                                                                             |
| `migrateApp.ts`                                                                 | `migrateApp(app)`: apply the app's migrations and record its release.                                                                                                                                                                       |
| `adapters/start.ts`                                                             | `start(host)`: run a host as a Node process until it is stopped.                                                                                                                                                                            |
| `appHost.ts`                                                                    | `appHost`, `AppHttpHostOptions`: scoped HTTP host without a SQL pool, with loopback defaults and optional proxy trust.                                                                                                                      |
| `appDatabase.ts`                                                                | `appDatabase`, `DatabaseConfig`: PostgreSQL composition with migrations, Reactivity and contract's `LiveServer`, for a process that is neither.                                                                                             |
| `setupDatabases.ts`                                                             | `setupDatabases()`: prepare the local development and test databases.                                                                                                                                                                       |
| `adapters/development.ts`                                                       | `development({ server, worker?, conditions? })`, `runDevelopment(options)`: run the server, the worker if there is one, and Vite in watch mode.                                                                                             |
| `localTracing.ts`                                                               | `localTracing(options?)`: scoped local SQLite spans and correlated logs with configurable attribute indexes.                                                                                                                                |
| `otlpTracing.ts`                                                                | `otlpTracing`: redacting Railway OTLP export of spans, logs and error reports for a process composed without `webHost` or `workerHost`.                                                                                                     |
| `RedactionPolicy.ts`                                                            | `RedactionPolicy`: provide the app's diagnostic key predicate derived by errors.                                                                                                                                                            |
| `redactingDiagnostics.ts`, `redactingTracer.ts`, `redactingRpcSerialization.ts` | `redactingDiagnostics(sensitive)`, `redactingTracer(sensitive)`, `redactingRpcSerialization(sensitive)`: compose native diagnostic and NDJSON boundaries. `redactingRpcSerialization` reads `RpcSerialization` from the Effect environment. |
| `migrationsIn.ts`                                                               | `migrationsIn(directory)`: an `AppModule` `migrations` value that loads the `migrations` folder in `directory` under Node.                                                                                                                  |
| `applicationServices.ts`                                                        | `applicationServices<Services>()`: name in an `AppModule` the services that the web server's `services` provide.                                                                                                                            |
| `servedGroup.ts`, `servedHandlers.ts`                                           | `servedGroup(group, websocket)`, `servedHandlers(group, handlers, buildVersion?)`: the served group, guards and handlers `appHost` composes, for a native RPC host.                                                                         |

### Install, setup and limits

```sh
pnpm add @shivaedev/server effect
```

Effect is the only required peer; a module's import path is its path under `src/`. Every module is server code: browser code imports contracts from `@shivaedev/contract`, identity declarations from `@shivaedev/identity` and error schemas from `@shivaedev/errors` instead.

Install the optional peers for the selected integration:

| Integration                                                      | Additional peers                          |
| ---------------------------------------------------------------- | ----------------------------------------- |
| `webHost.ts`, `workerHost.ts`, `migrateApp.ts`, `appDatabase.ts` | `@effect/platform-node`, `@effect/sql-pg` |
| `appHost.ts`                                                     | `@effect/platform-node`                   |
| `adapters/development.ts`                                        | `@effect/platform-node`                   |
- The package needs Node 24 or newer.
- The host adds tracing last on its server-side copy of the group. When composing a native RPC server directly, add `RequestTracing` last on the group so it wraps authentication too; see the [native-server example](https://github.com/ShivaeDev/platform/blob/main/docs/framework/request-context.md#request-id-identity-and-logging). Middleware outside that tracing boundary is responsible for its own diagnostics.
- Redaction recognizes declared field names and common credential shapes. Mark sensitive fields in RPC schemas and configure extra names once with `sensitiveKeys`. Keep sensitive values out of ordinary prose.

The [framework request-context guide](https://github.com/ShivaeDev/platform/blob/main/docs/framework/request-context.md) explains the browser and native-client Origin choices.
