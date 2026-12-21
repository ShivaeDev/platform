# @shivaedev/server

The application host for Effect apps: one Layer that runs migrations, serves native RPC and static assets over Node HTTP, checks sessions, redacts diagnostics and exports traces. Applications describe their contracts, handlers and session policy; the host owns the process around them.

For live queries, the host checks policies and registers read keys before reading and delivering the first result on the subscription. Every later matching change reloads the subscriber’s session and reruns its authorized handler in the process holding the socket. Each subscription keeps a result hash in memory, coalesces one pending rerun while another runs, and pushes changed values without a client read.

## Why you want this

Every Effect application needs the same server shell: wait for migrations, open a pool, serve RPC with bounded bodies and trusted proxies, keep secrets out of logs and traces, shut down cleanly. Assembling that by hand per app is a week of careful work and a long list of ways to get it subtly wrong. Here it is one call:

```ts
import { NodeRuntime } from "@effect/platform-node";
import { Layer } from "effect";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { Api, Handlers, Services, migrations, sessions } from "./app.ts";

NodeRuntime.runMain(
	Layer.launch(
		appHost({
			group: Api,
			handlers: Handlers,
			services: Services,
			postgresSettings: {},
			migrations: { loader: migrations },
			sessions,
			assets: "./public",
		}),
	),
);
```

The process migrates the database, serves `Api` at `/rpc` and the built client from the example app’s `public` folder, and stops in order on a signal.

## Using it

### How to think about it

The host composes pieces that live in their own packages. Request identity, sessions, Origin policy, permissions and Better Auth come from [`@shivaedev/identity`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#readme); shared failures and redaction from [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme); outside HTTP calls from [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme). This package hosts them: `appHost` serves the RPC group with the application's session policy, database and migrations.

The RPC host composes contract's `CommandGuard` with `publishCommand` and the `CommandPublication` port from `@shivaedev/changes/commandPublication.ts`. Session middleware supplies the viewer. Successful commands publish declared changes after their handlers finish committing, deduplicating changes already announced by the handler. Publication retries do not repeat the write; exhausted retries request a live resync while preserving the committed result. Failed commands publish no declared changes. A command that carries a sync token has it sent behind its keys through the same port once its handler has finished, including when it has no keys left to publish, and the host hands each token it receives to its live streams of the client the token names. A failed command sends no token. The host also serves the `platform.liveSync.request` command of contract's `LiveSync`, which writes nothing and exists to carry a token; [When a command's change is on the screen](https://github.com/ShivaeDev/platform/tree/main/packages/contract#when-a-commands-change-is-on-the-screen) describes what clients build from it.

The optional modules solve different boundaries. `adapters/makePlatformRuntime.ts` carries Effect services into Promise callers, and `subscriptionSignal.ts` combines subscription cancellation sources. Choose the modules that match the application rather than adopting every integration.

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

The host provides scoped `services`, `/health`, HTTP tracing with incoming W3C trace context, and diagnostic redaction. This entry needs `@effect/platform-node` and runs without `@effect/sql-pg`. Health returns 503 without SQL and 200 with reachable PostgreSQL. For migrations or deferred `application` construction, import `appHost` from `@shivaedev/server/appDatabase.ts` with the same HTTP route options. Add the native `group`, `handlers` and session policy as the app adopts native RPC, alongside any remaining HTTP routes.

Host option types include this HTTP-only shape. A wrapper that reads native RPC options first narrows with `options.group !== undefined` before reading `group` or `handlers`. Existing native `appHost` calls keep their options.

### Prepare local development

`setupDatabases()` from `@shivaedev/server/setupDatabases.ts` reads `DATABASE_URL` and `TEST_DATABASE_URL` through Effect Config and prepares both local databases with `@shivaedev/local-postgres`. Database names come from those URLs. `DOCKER_HOST` and `DOCKER_CONTEXT` are optional. Missing database URLs fail with a typed Config error; setup command failures retain their local-postgres error tags. Provide `ChildProcessSpawner` at the setup entry point, for example with `Effect.provide(NodeServices.layer)` before `NodeRuntime.runMain`. Migrations remain the application's responsibility.

`development({ server, worker?, conditions? })` from `@shivaedev/server/adapters/development.ts` starts the application entry points with Node's watch mode and runs `pnpm exec vite`. Leave `worker` out when the web process runs the jobs. Supply paths relative to the application directory and any export conditions its code needs. Provide `NodeServices.layer` to run it. When a process exits, the other processes stop and the Effect returns the first exit code, which the entry point can assign to `process.exitCode`. Use `runDevelopment(options)` from the same module for the Node entry point with that runtime wiring included.

### Host the application

`appHost` is the server entry point for an Effect app. For a PostgreSQL app, supply the native RPC group, handler and service Layers, migration loader, session policy and static asset directory. The host completes migrations before acquiring application services, starts Node HTTP with native Effect RPC over a WebSocket upgrade at `/rpc`, and provides SQL, Reactivity and `LiveServer` from `@shivaedev/contract/live-server/service.ts` to those Layers.

For feature modules, install the optional peer `@shivaedev/admin` and declare each registration with `satisfies AppModule` from `@shivaedev/server/AppModule.ts`. A registration takes one of three forms. A defined module registers as `module:` and takes its name from the module itself, so its registration gives none that could disagree. An RPC group served by hand-written handlers registers as `group` plus `handlers` plus a `name`, because nothing else names it. A registration that serves no RPCs, such as an application's foundation or a registration with only admin pages, ports, queues or workers, names neither and may give a `name`. Every form lists only what it contributes: `services` when it has a service Layer of its own, and `migrations: { loader, components? }` when it owns tables; a registration without either leaves the field out. `migrationsIn(directory)` from `@shivaedev/server/migrationsIn.ts` takes the folder that contains `migrations`, the same argument as `loadMigrationsIn` from `@shivaedev/sql/loadMigrationsIn.ts`, and returns `{ loader }` for the `migrations` folder in it, found by `loadMigrationsIn` under Node's `NodeServices.layer`, so a registration beside its `migrations` folder writes `migrations: migrationsIn(import.meta.dirname)` and needs the optional peer `@effect/platform-node`. Each migration in the folder is a `.ts` file; one whose SQL lives in a `.sql` file reads it and runs it with `sqlScript` from `@shivaedev/sql/sqlScript.ts`, as the [sql README](https://github.com/ShivaeDev/platform/tree/main/packages/sql#postgresql-migrations-one-discovered-folder) shows. Register caller-dependent Layers in the optional `requestServices` slot beside global `services`. Keep default adapters in its optional `ports` Layer, list the admin pages it serves, each `serveAdminPage(page, module)` from `@shivaedev/admin/server/serveAdminPage.ts`, in `admin`, and declare owned `queues` and a `workers` Layer on the module. `jobModule` from `@shivaedev/jobs/server/jobModule.ts` supplies those two fields from a jobs registration list.

```ts
import { Effect } from "effect";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { workerHost } from "@shivaedev/server/workerHost.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { notes, tasks, sessions } from "./app.ts";

const hosts = Effect.gen(function* () {
	const modules = yield* appModules([notes, tasks]);
	return {
		server: appHost({ ...modules, postgresSettings: {}, sessions }),
		worker: workerHost({ ...modules, postgresSettings: {}, migrations: { ...modules.migrations, mode: "wait" } }),
	};
});
```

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

The host's one boundary answers a retryable failure an operation does not declare as `ServiceUnavailable` and anything else undeclared as `InternalServerError`, for defined modules and hand-written contracts alike. Their messages default to `The service is unavailable. Try again later.` and `Something went wrong. Try again.`. Give `appModules` the application's own words once, and the boundary uses them for every module, as do MCP tools implemented with `toolHandlers` from `@shivaedev/mcp/toolHandlers.ts` on a host whose `services` include the returned `services`; the cause never reaches the client:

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

A service may come from another registration in the same list. The `replacements` Layer only overrides default ports, so a service that only the replacements provide is refused too: give it a default in a registration's `ports`. A service the application provides around the host instead belongs in a registration. A service the host's deferred `application` builds, such as one that needs the auth `betterAuthMount` returns, exists only after `appModules` runs: name it in a registration's `applicationServices` with `applicationServices<Grants>()` from `@shivaedev/server/applicationServices.ts`, as in `{ module: ConnectedApps, applicationServices: applicationServices<Grants>() } satisfies AppModule`, and provide it in the `services` Layer that `application` returns. The declaration names services by type alone and only lets `appModules` count them. The module's handlers still require it, so the host's Layer requires it, and the application cannot launch the host, until those `services` provide it. The check reads each module's services from its registration's own type, so it refuses a registration typed as `AppModule`, returned by a helper typed that way, or whose `module` is typed as `RegisteredModule`: that type has lost the services the module's handlers need. A `group` plus `handlers` registration typed as `AppModule` is refused too, because its type is the same. Declare the registration with `satisfies AppModule` instead.

`appModules` returns an Effect that rejects duplicate queue names before building any host. `DuplicateModuleQueue` from `@shivaedev/server/DuplicateModuleQueue.ts` identifies `queue`, `firstModule` and `secondModule`, naming a defined module by its own name, and `firstAdminPage` and `secondAdminPage`, the path of the first admin page of a registration without a name. Its message names a registration without a name by that page, or else says it has no name and to give it one. Repeating a name within one registration also fails. It combines the native RPC groups, handler Layers, the migration loaders and schema components of the modules that declare `migrations`, skipping the rest. It serves every registration's admin pages, in list order, as one group with their handlers, and returns them as `modules.admin`: the `pages` for navigation and the `documents` guard. Spreading `modules` into `appHost` passes `admin`, and the host mounts that guard in front of its document routes, so every `GET` or `HEAD` under `/admin` needs the matched page's permission, `/admin` itself any page's, and an unknown admin path answers 404, as the [admin README](https://github.com/ShivaeDev/platform/tree/main/packages/admin#guard-the-admin-documents) describes. The guard reads the host's `sessions`, so a host without sessions takes no admin pages; with no admin pages, `admin` asks for nothing. Migration numbers belong to one application-wide sequence. Existing hosts can continue to supply their groups, handlers, services and migrations directly.

The host builds `services` once for its lifetime and builds `requestServices` once per RPC call, including each call on a persistent WebSocket connection. Native RPC middleware supplies the request services after the identity middleware of the module or contract resolves the caller. The request Layer wraps every RPC the host serves, admin pages' RPCs included, whichever registration supplied it. A request service therefore needs every served RPC to provide what it requires: a service that requires `Subject` needs `selfSubject` or `accountSubject` on every contract, and one that requires `SessionUser` or `Identity` needs an identity middleware, such as `AuthenticatedUser` or an admin page's permission, on every contract. Otherwise the host's Layer still requires that service and the application cannot launch it. A service that answers for accounts named in its arguments, as identity's `AccountClock` does, requires no caller and belongs in global `services`. Request services yield global dependencies from the enclosing environment; leave those global Layers out of the request Layer so they are reused. `appModules` rejects global services that require caller context or a service registered in the request slot.

A `defineService` declares its dependencies in `requires` and its operations yield them. Keep each operation in an `Effect.fn` file beside `service.ts`, with a span named for the final segment of the PascalCase service ID and the operation: `RequestViewService.read` for a service ID ending in `/RequestViewService`. Register its Layer in `requestServices` when those dependencies include the caller. Its initializer can capture caller values and allocate an `Effect.cached` value: repeated reads share that value within one request, and the next request computes it again. Operations yield the service and call its methods. Register an infallible acquisition Layer in this slot; operation failures keep their contract's typed error channel. The host-version stream does not acquire application request services.

Pass `{ replacements: Layer.succeed(MyPort, implementation) }` as the second argument to `appModules`. Replacements take precedence over the combined default `ports` before module `services` acquire dependencies. Leave these ports unprovided in the module's service Layer; an adapter already captured by `Layer.provide` inside that Layer cannot be replaced from outside it. Missing ports and replacement Layer requirements remain in the host's requirement type. `workerHost` takes the same composition, provides its services to all module workers after database preparation, and scopes their lifetime to the returned Layer. Supply the shared `PgBoss` client through the service Layer in each process; the host and worker use the same module ports and replacements.

`workerHost` builds its database, services and workers inside the same redaction policy as `appHost`, and exports through the same OTLP pipeline, so do not provide `otlpTracing` around it. Its jobs Layer logs `Worker ready to take jobs` inside that pipeline once its workers fetch, as [jobs describes](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#once-per-runtime-provide-the-workers), so the application writes no readiness log of its own. Anything an application composes around the Layer that `workerHost` or `appHost` returns, such as `Layer.tap(() => Effect.logInfo(...))`, runs outside the host's redaction and exporter; put startup work in `services` or `workers` instead. Its logs, the causes its installed error reporters receive and its exported spans mask three sources: the built-in credential-shaped name rules from `@shivaedev/errors`, the names in `config.sensitiveKeys`, and the names of fields that the models of the repositories it builds mark sensitive with `sensitive: true` or a Redacted schema. A worker serves no RPC group, so no RPC schema adds names and no failure frame is masked. A job handler logs a stored row with that field as `<redacted>`, while what the job writes keeps the value. The jobs package logs each job attempt that fails or reaches its deadline at error level, with the failure as the line's cause, and the worker masks that line like its other logs. It reports nothing to the installed error reporters; a handler that wants a failure reported does so in its own Effect, as `Effect.withErrorReporting` does, and the worker masks the reported cause too.

```ts
workerHost({
	...modules,
	postgresSettings: {},
	config: { sensitiveKeys: ["customerReference"] },
	migrations: { ...modules.migrations, mode: "wait" },
});
```

An application with one service runs its jobs in the web process instead: it puts the jobs Layer, with its workers, in `appHost`'s `services` and passes its release as `migrations.release`, such as `RAILWAY_GIT_COMMIT_SHA`. The host builds services before it starts HTTP and closes them after HTTP stops answering, so on shutdown the jobs Layer lets active jobs finish before the pool closes. With a release the host provides `WorkerRelease` in every migration mode: once another process records a newer release, the jobs Layer stops fetching and logs `Workers paused for another database release` while HTTP keeps answering, and the new release's workers fetch only after the old ones have drained. A host whose services hold no workers takes no part in that hand-over, so it never holds back another release's workers. The migration step must record the release the host is given: `"migrate"` mode records it itself, `"wait"` waits for it, and `"check"` does not check it. When the recorded release is another one as the workers register, they wait for their own and the host logs `Workers wait for database release <release> to be recorded` once at warning level, with the recorded release as `recordedRelease`. The jobs Layer logs `Worker ready to take jobs` once its workers fetch, inside the host's redaction and export: the line means that this process fetches jobs, not that it has started. Shutdown runs only when the process ends through its scope, so launch it with `NodeRuntime.runMain`, and give the service a draining time beyond the jobs `stop` timeout, such as `deploy.drainingSeconds` on a [deploy](https://github.com/ShivaeDev/platform/tree/main/packages/deploy) `webService`. `appHost` ignores the `workers` field of `appModules`' result, so that a two-service application can spread `modules` into both hosts; a web process that runs them merges `modules.workers` into `services`, as below.

```ts
const server = Layer.unwrap(
	Effect.gen(function* () {
		const modules = yield* appModules([notes, tasks]);
		const release = yield* Config.String("RAILWAY_GIT_COMMIT_SHA");
		return appHost({
			...modules,
			postgresSettings: {},
			migrations: { ...modules.migrations, release },
			services: modules.workers.pipe(Layer.provideMerge(modules.services), Layer.provideMerge(jobsLayer)),
			sessions,
		});
	}),
);

NodeRuntime.runMain(Layer.launch(server));
```

```ts
import { NodeRuntime } from "@effect/platform-node";
import { Layer } from "effect";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { Api, Handlers, Services, migrations, sessions } from "./app.ts";

const Server = appHost({
	group: Api,
	handlers: Handlers,
	services: Services,
	postgresSettings: {},
	migrations: { loader: migrations },
	sessions,
	assets: "./public",
});

NodeRuntime.runMain(Layer.launch(Server));
```

`app.ts` exports the application's contracts, native Layers, numbered `Migrator.Loader` and a `Layer.Layer<SessionPolicy>` from `@shivaedev/identity/server/SessionPolicy.ts`. The database host entry needs the optional peers `@effect/platform-node` and `@effect/sql-pg` at the workspace's Effect version; install both for this entry point. Hosts without database wiring import `appHost` from `@shivaedev/server/appHost.ts` and need only the Node peer. `adapters/makePlatformRuntime.ts`, `subscriptionSignal.ts` and `rpc-server/publicConfigLayer.ts` still work without them.

The `sessions` Layer provides one identity `SessionPolicy` to handler middleware, sockets, change subscriptions and application routes. Construct it with `Layer.succeed(SessionPolicy, { origin, provider, roles })`; policy readers take no policy argument.

A session host also installs identity's subject resolver for contracts with `subject: selfSubject`, `subject: accountSubject(...)` or `subject: delegatedSubject(...)`, whose rule's service the host's `services` must provide or the host fails to start. It resolves the session account or authorizes the account a call names in its `x-platform-subject` message header, falling back to that header on the transport, before the handler runs and again at each stream recheck, supplies the branded `Subject` plus the actor's `Identity` and `SessionUser` to the request, and returns the declared typed refusal when delegation is denied. Business payloads do not carry an owner id. See [declared request subjects](https://github.com/ShivaeDev/platform/tree/main/packages/identity#declared-request-subjects) for declarations and session profile requirements.

Omit `services` when the app has no service Layer of its own. The host uses `Layer.empty`; handler requirements remain explicit, and a migrated host still provides its database services to handlers. Annotated options that declare service outputs, errors or requirements must supply a `services` Layer.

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
const Server = appHost({ group: Api, handlers: Handlers, routes: mounted.routes, sessions: Layer.succeed(SessionPolicy, mounted.sessions) });
```

Identity owns this list; the host uses it for transport admission and for CORS on everything it serves, including preflights, and the mount gives the same list to Better Auth's CSRF checks. Each listed origin receives its exact value in `Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials: true`. Wildcards and patterns are not expanded. Browser fetch calls must use `credentials: "include"`. Origins in `SessionPolicy.nativeOrigins` take precedence for bundled clients and keep their credential-free bearer behavior.

A listed origin's preflight is answered without running the handler, allowing `GET`, `HEAD`, `PUT`, `PATCH`, `POST` and `DELETE` and the headers the preflight asks for, so a route registered only for `GET` needs no `OPTIONS` route. A preflight from any other origin receives 403 without reaching the handler. An actual request from another origin, or without an `Origin`, reaches the handler with no CORS headers, so same-origin and server-to-server callers such as webhook senders are unaffected. An origin in `SessionPolicy.nativeOrigins` receives the same answers without `Access-Control-Allow-Credentials`, with `set-auth-token` exposed and the browser's cookie removed from the request.

Cookie SameSite and Secure settings remain the application's choice. Same-site HTTPS sibling subdomains can keep their current attributes; a frontend on another registrable domain needs Better Auth's `advanced.defaultCookieAttributes: { sameSite: "none", secure: true }` and an HTTPS API for cross-site cookies. Browser third-party-cookie restrictions still apply.

`assets` accepts a directory string or an `AssetOptions` object, extending native static-server options. For direct navigation to browser routes, use `{ root: "dist", spa: true }`. HTML files, including SPA fallbacks, default to `Cache-Control: no-store`, `Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY`. Fingerprinted assets default to `public, max-age=31536000, immutable`; other files use `no-cache`. A fingerprint is a dot- or hyphen-separated filename suffix before the extension with at least eight hexadecimal characters, or at least eight letters, digits, underscores or hyphens containing a digit or uppercase letter. HTML policy takes precedence over fingerprint detection, including custom HTML MIME types. HEAD, partial and conditional responses retain the selected file's policy.

When the root holds a `prerendered/manifest.json`, which `@shivaedev/build` writes for an application's [marketing pages](https://github.com/ShivaeDev/platform/tree/main/packages/build#prerendered-marketing-pages), `assets` serves each listed page at its path instead of the app shell. A page other than `/` goes to every visitor with `Cache-Control: public, no-cache` and the document's frame headers. The path `/` depends on the visitor:

- A request without a `Cookie` header gets the marketing home, and no session is looked up.
- A request with cookies goes through the session policy's provider, the same lookup RPC uses. With no session the visitor gets the marketing home; with a session, when the auth owner is unavailable, or when it has not answered within one second, the visitor gets the app shell, which checks again in the browser.

Both answers at `/` carry `Vary: Cookie`, and the marketing home there is `private, no-cache`. The build's own `/prerendered/...` paths answer 404, and a root without a manifest serves the app shell at every path as before. The build's list of those paths, `/prerendered.json`, is served like any other asset, with `Cache-Control: no-cache`, so a service worker that fetches it gets the current deploy's list.

Static layers mounted manually through `routes` keep Effect's native behavior. The [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter) uses `routes` for static assets and Better Auth at `/api/auth/*`, with provider-owned cookies and the host's RPC session middleware.

The listener uses `HOST` or `127.0.0.1`, uses `PORT` or 3000, and reads `DATABASE_URL`. Set overrides in the one `config` object: `host`, `port` (0 selects an ephemeral port), `maxBodySize`, `databaseUrl` and `listenDatabaseUrl` (Effect `Redacted<string>` values), `applicationName`, and optional `changes`. Migration options accept `table` and `lockTimeout` (default `effect_sql_migrations` and five seconds). Native Layer failures remain in the build error channel; missing application dependencies remain in the requirement type.

Set `config.socketPath` to serve the application over a Unix socket instead of the default TCP listener. Also set `config.port` to serve the same routes on both listeners; `HttpServer.address` then reports the TCP address. With only `socketPath`, `PORT` does not enable TCP and `HttpServer.address` reports the public socket path. The parent directory must exist. The host publishes the socket with mode `0600`, replaces an unanswered stale socket at startup, refuses an already running listener, and removes its socket on shutdown. Startup uses a private staging directory and a sibling `.<socket-name>.starting` lock. If a process is forcibly killed during startup, remove that lock before restarting, after confirming no startup is still running.

Unix clients can call HTTP RPC and subscribe through WebSocket RPC over the same socket path. Unix requests use filesystem access for transport admission; session middleware and query read policies still apply. TCP keeps its loopback, origin and proxy checks.

RPC request bodies are limited to 1 MiB by default. Set `MAX_BODY_SIZE` to a byte count or override it with `config.maxBodySize`, a nonnegative safe integer. An oversized NDJSON body, fixed-length or chunked, returns a 4xx before any RPC handler runs. The same byte limit applies to each WebSocket RPC message, including binary messages and the combined payload of continuation frames. The limit is per message and the same for every RPC on the socket; no operation has a limit of its own. An oversized message closes the whole connection with code 1009 before any RPC in that message runs, so every call in flight on it fails; native Effect socket clients receive a typed `SocketError` with a `SocketCloseError` reason. The host logs one warning for each refusal with the limit, the message size and the RPC path, annotated as `rpc.maxBodySize`, `rpc.messageSize` and `url.path`, and never any of the message's content. The size is `unknown` when the Node listener's WebSocket server refuses the message as it arrives, before the host reads it. The limit includes bearer authentication frames, and zero refuses every nonempty message. This limit applies to the host's RPC route.

For a native `HttpRouter` route outside RPC, an Effect handler reads the request body with `readBoundedBody` from [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme), which rejects oversized bodies with a typed 413 failure.

On TCP, ordinary POST RPC uses `localRpcGuard` from `@shivaedev/identity/server/adapters/local.ts`: it requires a loopback peer and Host, same-origin or absent Origin, and the NDJSON content type. The WebSocket upgrade uses the same loopback, origin and trusted-proxy checks without an HTTP body content type. Session lookup uses the upgrade's transport headers; RPC message headers cannot replace its cookie or Origin. Session middleware revalidates authenticated streams at `streamRevalidationInterval` and ends revoked subscriptions with typed `Unauthorized`. Cookie-authenticated sockets remain open; later protected calls use the same session checks. Automatic live subscriptions reload the session before each hint and use its current roles and grants for the query policy and any pushed query result. A policy denial keeps an established subscription open; delivery resumes on the next authorized hint. POST RPC refuses `$changes` subscriptions with the contract’s typed `WebSocketRequired` error and a message saying they need the WebSocket protocol. The host applies `RequestTracing` last to every served RPC, including loopback RPC, so it wraps authentication and handlers without a per-contract tracing declaration. Existing tracing declarations run once at that outermost boundary. With a session policy, contracts declare `Authenticated` and `MaybeAuthenticated` as needed; the host supplies their implementations. For `AuthenticatedUser`, merge `authenticatedUserLayer()` from `@shivaedev/identity/server/session.ts` beside the handlers. Declared errors retain their Schema types. Applications still own resource authorization. Every served handler, every `contract()` operation and its `$changes` subscription included, runs inside the host's one RPC boundary, so a defect or an undeclared failure answers `InternalServerError` and a retryable one answers `ServiceUnavailable`, in the `wording` given to `appModules`, for a read and a live rerun alike. An application that serves through `appHost` or `hostRpcRoutes` without `appModules` provides `BoundaryWording` from `@shivaedev/errors/BoundaryWording.ts` into its handlers, as `handlers.pipe(Layer.provide(Layer.succeed(BoundaryWording, { message, unavailable })))`: the boundary reads the wording from the handlers' own context, so a wording merged beside them is never read. Build hand-written handlers with `rpcHandlers(group, handlers)` from `rpcHandlers.ts` in place of the group's `toLayer`, returning a plain object instead of `group.of(...)`; Quality's `effect/rpc-handlers` reports a host-served group's `toLayer`. Like MCP's `toolHandlers`, its handlers may fail with anything, a `SqlError` included, because the boundary answers every failure they leave undeclared. The cause reaches the error reporter, never the client. A native RPC whose error schema cannot carry `InternalServerError` cannot encode that answer, so its client receives an encode failure that carries none of the cause, and the host reports both.

Native clients that cannot set upgrade headers use `makeClient`'s `bearerToken` option from `@shivaedev/contract/makeClient.ts`. On session hosts, `GET /rpc?auth=frame` requires a first text frame shaped as `{"_tag":"Authenticate","token":"<credential>"}` within five seconds, with at most 8192 characters. The host consumes that frame before starting native RPC and supplies its bearer as the socket's transport Authorization header. The existing session provider, identity middleware, Origin policy and query read policies apply to every call and live read. RPC message headers cannot replace the authenticated credential. Bearer admission and the WebView Origin both come from the auth declaration's `nativeOrigins`, through the mount's `sessions`. A long-lived bearer is never placed in a URL.

Invalid, expired, malformed, oversized or missing first-frame credentials close the socket with code 1008 and reason `Authentication required`; session-provider failures close it with code 1011 and reason `Authentication unavailable`. The host checks the bearer socket's session at `streamRevalidationInterval`, including when no subscription is active, and closes it with code 1008 when the session is revoked, expires or changes identity. The session remains subject to the same per-call and per-hint checks as cookie sessions.

Every response from the host's native RPC endpoint carries `Cache-Control: private, no-store`, including mixed public and authenticated batches, typed failures, transport rejections, body-read failures and streams. The host sets this at the outer response boundary without inspecting batch contents.

For local tools, use `policy: "loopback"` with contracts that do not use session middleware to serve RPC without a session provider. The same TCP guard applies. This policy does not use `TRUSTED_PROXY`. Set `rpcPath` to choose another native RPC route; `/rpc` remains the default.

Import `appHost` from `@shivaedev/server/appHost.ts` to host an app without a database. This form creates no SQL pool and reads no `DATABASE_URL`; `AppHttpHostOptions` describes it. `AppHostOptions` requires migrations for database-backed hosts:

```ts
import type { AppHostOptions } from "@shivaedev/server/AppHostInput.ts";
```

A service that needs SQL still requires a SQL Layer. Provide `appDatabase` to the application’s service Layer when it owns database composition.

Set `config.buildVersion` to the deployed build ID to announce it over the host's native RPC socket. `platform.hostVersion.watch` sends that opaque string when subscribed and stays open; a reconnected subscriber receives the replacement host's ID. Omitting the option leaves the stream silent. Embed the same ID in the browser bundle and use React's `deployUpdate` controller to expose a superseded bundle without polling health. The application supplies reload wording and confirmation.

`appHost` serves unauthenticated `GET /health`. It queries its SQL client on each request and returns `200` only when the query succeeds within two seconds; a missing SQL client, query failure or timeout returns `503`. Both responses have `Cache-Control: no-store`; the 200 has an empty body and the 503 an `application/problem+json` problem without detail. This route also works when the SQL client comes from the application’s `services` Layer. Use it for database readiness checks.

Set `migrations.mode: "check"` on `appDatabase` or a database-backed `appHost` when a separate pre-deploy command owns migrations. Startup reads the ledger and fails with native `MigrationError` (`kind: "BadState"`) if any required migration ID or name is missing or a schema component is pending; it does not run migrations or create a ledger. Later ledger entries are allowed for rolling deployments. Use `migrations.mode: "wait"` for services that can start before that pre-deploy command finishes. It re-reads the ledger and every registered component every second until all are current, then starts the application, and fails once five minutes pass while still behind. Set `migrations.pollInterval` with an Effect duration input to change the polling interval. If the first check finds pending work, Effect’s logger emits `Waiting for database migrations` at info, then `Still waiting for database migrations` every 30 seconds independently of polling. These lines carry `pendingMigrations` (ID and name) and `pendingComponents` (name and detail) annotations. A later successful check logs `Database migrations current` once; timeout logs `Timed out waiting for database migrations` with the pending annotations before failing. An initially current schema emits none of these lines. The host adds no connection details or secrets to these diagnostics. Timeout fails with the same `MigrationError` as `"check"`; interruption stops polling and closes the pool. SQL failures fail immediately. With `mode` omitted or `"migrate"`, startup applies pending ledger migrations with a five-second lock timeout unless `migrations.lockTimeout` overrides it, then applies schema components outside the ledger transaction.

Pass `migrations.components` beside `loader` for storage managed by another engine. For pg-boss, register `pgBossSchema({ schema: "app_jobs" })` from `@shivaedev/jobs/server/schema.ts`, then start every jobs Layer with `migrate: false`. `check` and `wait` use the same `MigrationError` readout for pending ledger IDs and component names and details, including pg-boss’s installed and required versions.

The host provides the `effect/crypto` services of `NodeCrypto.layer` from `@effect/platform-node`, such as `SecureRandom` and `Digest`, to preflight, deferred application construction, application services and handlers. It also provides `ColumnKey` from `@shivaedev/sql/ColumnKey.ts`, which reads `COLUMN_ENCRYPTION_KEY` when the host builds a repository whose model has a field marked `encrypted`: such a host dies at startup with `ColumnKeyError` when the key is missing or malformed, and a host without encrypted fields needs no key. `workerHost` provides the same services and refuses to start the same way. See [Fields encrypted at rest](https://github.com/ShivaeDev/platform/tree/main/packages/sql#fields-encrypted-at-rest). Generate invite codes and tokens through `SecureRandom`; see the [secure invite code example](https://github.com/ShivaeDev/platform/blob/main/docs/framework/README.md#secure-invite-codes-and-tokens). Use `Random` for non-secure choices.

Supply `preflight: AppConfigLive` to `appHost` to build a native Layer before checking or applying migrations, or constructing the application. Use it to validate configuration such as app IDs, keys and invite lists. Its errors stay in the returned Layer's typed error channel, its requirements other than `Crypto` remain external requirements, and its services are available to migrations, application construction, services and RPC handlers as well as callers of the host Layer. Preflight resources close with the host scope. The option also works without migrations.

Preflight logs pass through the host's redaction, including logged failure causes and annotations. The original typed failure remains available to callers. Direct hosts derive the policy from their RPC schemas and `config.sensitiveKeys`; deferred hosts use the built-in credential-shaped name rules and their `config.sensitiveKeys` during preflight, before their application's schemas are available. Ordinary startup messages and annotations remain intact.

When construction itself touches the schema, use `appHost({ migrations, config, postgresSettings, application })`. `application` is a native Effect that returns the HTTP host options (`group`, handler and service Layers, session policy, and optional HTTP config other than `sensitiveKeys`). List extra sensitive names once in `appHost`'s own `config.sensitiveKeys`, beside the database settings; the options the Effect returns cannot list them. Every other host option, such as `aliasHosts`, `assets`, `routes` or `sessions`, belongs in the options the Effect returns; given beside `application` it is a type error. The host first builds `appDatabase`, then evaluates this Effect in the host scope with SQL, Reactivity, `LiveServer` from `@shivaedev/contract/live-server/service.ts` and the host's repository model collector available, so services the Effect builds itself with `Layer.build`, as the starter does, report their owned models and sensitive fields to the host that serves and masks them. The Effect and its database run inside the host's redaction policy, so the logs it writes are masked, and so are the logs of a fiber it forks or of a service that keeps the context it captured there, for the life of the process. From its first line the policy holds the built-in credential-shaped name rules and `config.sensitiveKeys`, and it adds the field names of each model as its repositories declare it; the RPC group's schema names apply once the Effect returns the group. A failed migration or schema-current check prevents construction. Initialization requirements and errors stay in the returned Layer's types, and acquired resources close with the host scope.

```ts
const host = appHost({
	config: { databaseUrl, sensitiveKeys: ["customerReference"] },
	postgresSettings: {},
	migrations: { loader: migrations, mode: "check" },
	preflight: AppConfigLive,
	application: Effect.gen(function* () {
		const { routes, sessions } = yield* makeAuth();
		return { group: Api, handlers: Handlers, services: Services, routes, sessions };
	}),
});
```

Construct Better Auth inside `application`, since its constructor starts schema validation. Keep validation enabled so a current migration ledger with missing auth columns still reports drift. The starter uses this form after its pre-deploy migrations.

Railway tracing is the default error and trace destination. The starter enables tracing for both services in `.railway/railway.ts`; Railway injects the endpoint, authentication headers and service identity. `appHost` and `workerHost` export through the redacting Effect OTLP/HTTP pipeline. Leave exporter endpoints unset on Railway so its injected configuration takes effect. Outside development mode, without an endpoint, no exporter or export loop is built, even when service metadata is set. The `http/protobuf` default follows the [OpenTelemetry recommendation](https://opentelemetry.io/docs/specs/otel/protocol/exporter/#specify-protocol); unsupported protocols, including `grpc`, fail startup with a `ConfigError` naming the value. Header and resource-attribute values are `key=value` pairs with URL-encoded values. Configuration is read through Effect Config.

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
| `OTEL_EXPORTER_OTLP_TIMEOUT`         | `10000` ms                                      | Timeout for each HTTP export attempt, including its response body.   |
| `OTEL_EXPORTER_OTLP_TRACES_TIMEOUT`  | General timeout                                 | Overrides the request timeout for traces.                            |
| `OTEL_BSP_SCHEDULE_DELAY`            | `5000` ms                                       | Effect tracer's batch export interval.                               |
| `OTEL_BSP_MAX_EXPORT_BATCH_SIZE`     | `1000` spans                                    | Effect tracer's batch-size trigger.                                  |
| `OTEL_BSP_EXPORT_TIMEOUT`            | `3000` ms                                       | Effect tracer's shutdown flush bound, capped at the request timeout. |

Timeouts fail through the HTTP client's typed transport-error channel and use the same warning path as other transport failures. Effect retains its native retry policy; the request timeout applies to each attempt. The batch defaults follow Effect's `OtlpTracer.layer`. Its options cannot express a separate batch-operation deadline or a queue capacity, so `OTEL_BSP_EXPORT_TIMEOUT` controls shutdown only and `OTEL_BSP_MAX_QUEUE_SIZE` is unsupported. Other `OTEL_BSP_*` variables are unsupported.

For existing Railway services, enable manual tracing per service and environment, then redeploy. The starter does this through `tracing: { enabled: true, autoInstrumentation: false }` in its infrastructure configuration (it needs a Railway CLI that supports the `tracing` setting). Railway documents that it injects the `OTEL_*` variables, including `OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`, only when the app sets no endpoint of its own. The framework exports through Effect's own `effect/observability` OTLP tracer; eBPF auto-instrumentation is outside this path. `appHost` and `workerHost` export through this pipeline themselves. For a process composed without either, such as a worker built on `appDatabase` alone, provide `otlpTracing` from `@shivaedev/server/otlpTracing.ts` to its application Layer; it masks only the built-in name rules unless `RedactionPolicy` supplies a wider policy. Railway accepts traces only: logs become `effect.log` spans with a `log` event, and Effect `ErrorReporter` reports become failed `effect.error` spans with exception events. Both use the same exporter and redaction as application spans; no OTLP logs endpoint is used. Exported diagnostic annotations mask the entire `rpc.payload`, since a request value can repeat a sensitive error field under a public payload key. The exporter batches ended Effect spans and flushes during scoped shutdown with a three-second bound by default. When it exports, the context the host is built into carries the exporter's `OtlpExporter.Flusher` from `effect/observability`, so a test can flush the running host's spans instead of shortening `OTEL_BSP_SCHEDULE_DELAY` or closing the host; test-story's `otlpReceiver` does this with `receiver.flushHost` provided that context. The first failed export logs a warning with the collector status and redacted response body, or the transport failure kind when no response arrives. Repeated failures stay quiet until a successful export. Collector connection failures and HTTP errors leave requests, jobs and shutdown successful.

`appHost` mounts `POST /_platform/errors`. Mount `useBrowserErrors` from `@shivaedev/react/client/adapters/useBrowserErrors.ts` once in the root component to forward uncaught browser errors and unhandled rejections, including before sign-in. The route accepts `{ kind: "error" | "unhandledrejection", message, stack?, url }`, returns 202, and reports through the server redaction and `ErrorReporter` pipeline at Error severity. Quoted literals in browser messages and stacks are masked before reporting; diagnostic text and stack frames remain readable. It accepts at most 20 reports per minute per client IP per process, returning 429 afterwards. Railway's `x-real-ip` is used only from a configured trusted proxy; otherwise the socket peer identifies the client. Origins other than the host's own and those in `SessionPolicy.nativeOrigins` return 403. Invalid JSON or reports over 16 KiB return 400. Every refusal the host answers outside RPC, here and on the browser trace route, the RPC and auth preflights and `/health`, carries an RFC 9457 `application/problem+json` body built by `problemDetails` from `@shivaedev/errors/problemDetails.ts`: a request rejection states its reason in `detail`, and a server failure such as a session-provider outage carries no detail. Limits reset with the process and are independent across replicas.

Set `browserErrors: { log: true, includeUserId: true, requireSession: true }` on `appHost` for the recommended signed-in application setting. `log` writes one Error log with the masked message and stack per accepted report, including when OTLP export is off. `includeUserId` resolves the session and adds `user.id` to the HTTP span and error report when signed in. `requireSession` rejects signed-out reports with 401; a session-provider outage returns 503. Session lookups use the host's session and origin policy. With no session policy, requiring a session rejects reports. A page from a native origin is signed in when its report carries the bearer credential, which [`useBrowserErrors` sends](https://github.com/ShivaeDev/platform/tree/main/packages/react#name-the-host-of-a-native-shell). All three options default to false, preserving reports before sign-in without session lookups or an extra log line. `browserErrorRoute(options?)` accepts the same options when composed directly; provide `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` with `{ trustedProxy, clientIpHeader }` to give it the host's proxy trust.

Set `browserTraces: true` on `appHost` to export browser spans through the host's own origin, so the browser bundle needs neither the collector's credentials nor a cross-origin collector. The host then mounts `POST /_platform/otlp/v1/traces` and forwards each export with Effect's `OtlpProxy` to the trace endpoint and `OTEL_EXPORTER_OTLP_HEADERS` the server's own export uses. `OtlpProxy` forwards bodies unchanged, so the host first decodes the export as OTLP JSON, masks sensitive attributes and URL credentials in resource, span, event and link attributes and the span status message with `RedactionPolicy`, and forwards only the fields it decoded. A protobuf export is refused with 415 because the host would forward it unread, a body that is not an OTLP trace request with 400, and a body over 512 KiB with 413. Without an OTLP endpoint the route still applies the same origin and rate checks, then answers 204 and drops the export, so a browser tracer needs no switch for environments that do not export. In the browser, add `browserTracing` from `@shivaedev/react/client/adapters/browserTracing.ts`, which exports to the path `BROWSER_TRACES_PATH` from `@shivaedev/contract/browserTraces.ts` names.

Each forwarded export is an HTTP request to the host, so the host also records a server span for it.

With `NODE_ENV=development` and no OTLP endpoint, `appHost` and `otlpTracing` record to `node_modules/.cache/@shivaedev/server/traces.db` in the working directory using Node's SQLite support, so the store stays out of Git through the ignore entry the application already has for `node_modules`. `runDevelopment` sets this mode for its child processes. A working directory without a `node_modules` folder gets none: the store is then `traces.db` in a folder of the system's temporary directory, and a log line at startup names the file. The folder's name carries the user's id and a hash of the working directory, so it stays the same across restarts, and it is created for its owner alone. When that name is taken by a link, by another user's folder or by a folder that others can reach, the host records in a newly made private folder instead and the log line names both. Set `PLATFORM_TRACE_STORE` to choose another file and `PLATFORM_TRACE_INDEXED_ATTRIBUTES=orderId,projectId` to index application attributes; spaces around a name and empty entries are ignored. Indexed values use the same redaction as the stored spans. An explicit OTLP endpoint takes precedence; other modes without an endpoint keep export disabled.

Records flush every second on a live maintenance clock and when their scope closes. Application clock jumps do not replay flush intervals. The store retains the latest five completed recorder runs, deleting older spans, logs and attribute indexes when a recorder closes. Active recorders remain writable until their scopes close.

An application's web and worker processes share one store. A write that finds the store held by another writer, such as the other process or a SQLite viewer with an open transaction, waits for it on the maintenance clock for a little over a second. If the store is still held, the recorder drops that batch and logs one warning that names the file and the number of spans it dropped; later drops stay quiet until a write succeeds. Requests and shutdown go on either way. A run whose closing write was dropped is never marked completed, so retention keeps it as it keeps the run of a process that stopped without closing. Any other write failure still fails the recorder's scope. A recorder that cannot open the store for the same reason fails to start, with an error that names the file and says another writer holds it. Logs use the existing `effect.log` diagnostic spans; the `logs` view exposes their parent span ID and trace ID. Open the file with any SQLite viewer, or inspect it directly:

```sh
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT name, trace_id, span_id, data FROM spans ORDER BY started_at_millis DESC LIMIT 20"
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT trace_id, span_id, data FROM logs ORDER BY at_millis DESC LIMIT 20"
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT span_id FROM span_attributes WHERE key = 'orderId' AND value = 'order-42'"
```

For explicit composition, provide `localTracing({ path, indexedAttributes, clock })` from `@shivaedev/server/localTracing.ts` to the application's Layer. All options are optional, and `path` defaults to the same store. The recorder writes its pending spans every second and keeps the five latest finished runs. Supply a native `clock` to control flush timing and the wait for a held store in stories; span timestamps still follow the application clock. It reads `SecureRandom` from Effect's environment for the id of each run, which the development configuration provides from `SecureRandom.layerWebCrypto`. It uses `RedactionPolicy`, including host schema sensitivity, and preserves the application's installed tracer and console loggers. Local recording and OTLP export are alternative sinks; compose one per application scope.

Exported HTTP server spans use `{method} {route}` with `http.route` for matched RPC and router paths, including parameter templates; unmatched requests use the method alone. Their `url.path` and `url.full` show the matched route instead of the path, and a page, a wildcard route or a request no route matches shows its path with each identifier segment as `:id`, as `maskedPath` from `@shivaedev/errors/maskedPath.ts` decides, so `/orders/12345/items` is traced as `/orders/:id/items`. Every span recorded while serving a request masks that request's path, in its raw and decoded forms, wherever its name, attributes, events, status or exception events repeat it, and a request target no URL parser reads is masked whole: the host masks each value as the request's fiber records it, so a log, child span or failure shows the path masked however the spans are batched for export. Text that names other paths, or the request's ids on their own, is not masked this way. Address attributes (`url.full`, `url.path`, `http.target`, `http.url`) show their ids masked on every span and span event, including spans recorded outside a request such as the browser's. Logs and error reports made while serving a request show its path the same way, such as an `HttpServerError`'s address. A server span keeps `client.address` only when it is a loopback address or the trusted proxy, since otherwise it is the visitor's own. A browser error report's page address, and the addresses on browser spans, are masked the same way. An RPC's payload reaches a log or an exported trace only as `<redacted>`, in the failure log, on its log span and on the RPC's own span, while the local developer trace store masks it field by field, because its fields repeat what the visitor typed under names no policy can know. A browser span event's quoted text is masked like a browser error report's message. `appHost` continues incoming W3C `traceparent` context in RPC handling, including one sent by an edge proxy, whether or not an exporter is configured.

Both JSON and protobuf export serialization apply sensitive-key and credential-text redaction to span attributes, events, links, error details and resource attributes. Credential text includes JWTs, Bearer/Basic credentials, sensitive assignments including bare `sig=...` anywhere in text (with or without `?`), and complete PEM private-key blocks through their matching END marker, including RSA, EC, OPENSSH and encrypted private keys. Matches become `<redacted>`. `sig` uses the shared sensitive-key policy for attributes and text. URL query values, fragments and user information are also redacted. Exporter headers stay in the collector request, outside the spans. Applications must still avoid placing secrets in span names, free text or custom attributes.

Set `config.maxConnections` on `appDatabase` or a migrated `appHost` to bound the PostgreSQL pool. The host composes sql's [`postgresLayer`](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#one-postgresql-pool-per-application), exposing the native `PgPool` service alongside `PgClient` and `SqlClient`. Application services that need raw connections read `PgPool` from `@effect/sql-pg/PgPool`; reservations share the client's connection budget. The change listener reserves one connection; when transactions hold the remaining connections, another query waits until a transaction releases its connection. A daemon with long-lived RPC streams can use `config.disablePreemptiveShutdown: true` so scope closure interrupts an active HTTP RPC stream and runs its finalizer before host disposal completes, without waiting for Node's preemptive graceful-shutdown timeout. Omitting it keeps Node's native graceful-shutdown default.

The host defaults to `config.connectionTTL: "10 minutes"` and `config.idleTimeout: "1 minute"`. Both accept native Effect durations; `config.minConnections` controls the idle floor. Lifetime expiry replaces a query connection on its next checkout, allowing active queries and transactions to finish. The reserved change listener stays connected past the pool lifetime, including with a separate listener URL. No PostgreSQL `idle_session_timeout` is set: an idle LISTEN session must stay alive.

Database pool maintenance, worker-release coordination and change-listener heartbeats, deadlines and retries use the live clock. A story can advance its application clock by days while the host and job worker keep running; handlers and jobs still see the advanced application time. For stories about database lifecycle timers, pass the story's native `Clock.Clock` service as `config.clock` on `appDatabase` or `appHost`. This option applies to worker-release timers and both application and separate listener pools; it does not change the application clock or migration wait timers.

To pass worker-release time in a story, build `hostTime()` from `@shivaedev/test-kits/host/time.ts` under a native `TestClock`, then provide its `layer` to the host that runs the workers. `timePasses(duration)` advances that clock, writes the worker's lease heartbeat at the new time and waits for its release check. Production leases retain PostgreSQL's wall clock. Give separate worker processes the same starting timestamp. When an old worker drains a deliberately held job, advance it with `{ poll: false }` to write its heartbeat without waiting for the drain, then advance the replacement normally. After killing a worker, advance only the replacement; the crashed lease then expires on story time.

For a deployment behind a proxy, set `HOST=0.0.0.0` and `TRUSTED_PROXY` to a comma-separated list of proxy peer IPs or CIDR ranges (IPv4 or IPv6), or use `config.host` with `TRUSTED_PROXY`. Only matching peers may supply `X-Forwarded-Host` and `X-Forwarded-Proto` (`http` or `https`) for the guard's same-origin check; the proxy must overwrite both headers and preserve Origin. A single authority is required, and comma-separated forwarding chains are refused. IPv4-mapped IPv6 peers match their IPv4 address. A session host bound to a non-loopback address refuses to boot without `TRUSTED_PROXY`, with a typed `TrustedProxyRequired` error from `@shivaedev/server/TrustedProxyRequired.ts` naming that setting and how to supply proxy peer addresses or CIDR ranges. Local loopback hosts keep working without proxy trust; `policy: "loopback"` does not use proxy trust. Malformed addresses or ranges fail `appHost` startup with a typed `ConfigError`. The starter's Railway deployment works out of the box: its web configuration supplies `TRUSTED_PROXY=100.64.0.0/10` and `AUTH_CLIENT_IP_HEADER=x-real-ip`, so matching peers supply forwarded client IPs for auth and the HTTPS authority for RPC origin checks. Set `PUBLIC_URL` to the app's HTTPS URL for secure session cookies. NDJSON and the application's session Origin policy still apply. See the [deployment quickstart](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md#deploy).

Better Auth's mount follows the same `HostClientAddress` as the host, so inside `appHost` the Railway settings above (`AUTH_CLIENT_IP_HEADER=x-real-ip` with `TRUSTED_PROXY=100.64.0.0/10`, as `@shivaedev/deploy`'s `webService` sets them) choose its client address too: it reads `X-Real-IP` and ignores spoofed `X-Forwarded-For`. A mount served by its own `HttpServer` provides `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` with the same `trustedProxy` and `clientIpHeader`, and `HttpIncomingMessage.MaxBodySize`.

A host given an RPC group directly, rather than the `appModules` result, takes handlers for that group: build them with `rpcHandlers(Api.application, ...)` from `@shivaedev/server/rpcHandlers.ts`, given a handler object or an Effect that builds one, then pass the full `Api` to the host and client. `Api.application` is the native RPC group without the reserved `$changes` stream; the host supplies that handler. The explicit `Api.omit("<namespace>.$changes")` form also works.

Set `LISTEN_DATABASE_URL` to a direct or session-mode connection when `DATABASE_URL` uses a transaction pooler. `config.listenDatabaseUrl` overrides that setting; when neither is set, the listener shares the application pool. Both URLs must reach the same database. A separate listener pool reserves one connection; the application pool continues to own migrations, writes and heartbeat publication. Startup waits for the listener to receive its own heartbeat. A timeout fails the host with `PostgresListenerError` from `@shivaedev/sql/PostgresListenerError.ts`, naming the selected connection setting. Fix the URL before restarting; a startup timeout does not fall back to periodic reconnects. Established listeners retain their reconnect and Resync behavior.

Database-backed hosts enable PostgreSQL change delivery by default and serve each contract's reserved change stream under its middleware. After a command handler succeeds, its declared invalidation keys publish without repeating keys already announced by repository commits. The handler keeps ownership of its transactions and error mapping. `config.changes.channel` overrides the app-derived default, and heartbeat and retry settings remain optional. Use the same application name or channel across web and worker processes. A worker can provide `appDatabase({ migrations, config, postgresSettings })` without starting HTTP. See [commit-bound changes](https://github.com/ShivaeDev/platform/blob/main/docs/framework/changes.md) for defaults and limits.

### Send other hosts to the public origin

When the application answers on more than one host, such as `example.com` beside `www.example.com`, list the others as `aliasHosts`:

```ts
appHost({ aliasHosts: ["example.com"], group, handlers, sessions });
```

A request for an alias host gets a permanent redirect (308, which keeps the method and body) to the same path and query on `PUBLIC_URL`, so the app never runs on a second origin: no page, RPC call or sign-in is served there. Each entry is a bare lowercase host name; one with a scheme, a port, a path or capitals fails startup with `InvalidAliasHost`. A host with one trailing dot, such as `example.com.`, is the same host. The host reads the alias from `X-Forwarded-Host` only when the peer matches `TRUSTED_PROXY`, taking its first value when the proxy lists several, and from `Host` otherwise. Only the request's path and query are carried over, so an address such as `//elsewhere.example` stays on the public origin. `PUBLIC_URL`'s own host is never treated as an alias, so the same list works in every deployment.

Paths under `/.well-known/` are answered on the alias itself, because password managers and Apple read files such as `assetlinks.json` and `apple-app-site-association` from the host they ask and follow no redirect. The application's own routes and static files there answer as usual, and a missing one is not found: the SPA's page is never served in its place.

### Public client configuration

Use one `publicConfig` declaration per application as the one path for server configuration that a client needs. Declare only public fields in a shared Schema; the declaration creates a standard contract query, so applications write no config RPC. Keep private configuration in server modules.

```ts
import { Schema } from "effect";
import { publicConfig } from "@shivaedev/contract/publicConfig.ts";

export const PublicConfig = publicConfig(Schema.Struct({ installUrl: Schema.URL }).pipe(Schema.encodeKeys({ installUrl: "INSTALL_URL" })));
```

On the server, merge the declaration into the application's group and its generated handler Layer into the handlers:

```ts
import { Layer } from "effect";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { publicConfigLayer } from "@shivaedev/server/rpc-server/publicConfigLayer.ts";
import { Api, Handlers, sessions } from "./app.ts";
import { PublicConfig } from "./public-config.ts";

export const Server = appHost({
	group: Api.merge(PublicConfig),
	handlers: Layer.merge(Handlers, publicConfigLayer(PublicConfig)),
	sessions,
});
```

`publicConfigLayer` reads `Config.schema` from the host's native ConfigProvider when the handler Layer builds. Missing or invalid required fields fail startup with a typed `ConfigError`. An optional second argument supplies a native Config path: `publicConfigLayer(PublicConfig, "PUBLIC")` reads `PUBLIC_INSTALL_URL` with the default environment provider. Only schema-declared fields are loaded and serialized; other server values never enter this response. The generated query has no session middleware, so it can supply public configuration before sign-in. Merge it alongside authenticated contracts rather than applying authentication to the merged group.

On the client, put the contract in the record of the same `makeClient` as the other contracts, on the shared WebSocket:

```ts
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { PublicConfig } from "./public-config.ts";

const { config } = makeClient({ config: PublicConfig }).api;

export function usePublicConfig() {
	return useQuery(config.get.query());
}
```

Render inside the application's native registry provider. The query's `data` is an `Option<{ readonly installUrl: URL }>`: the same codec validates server configuration and decodes the RPC response on the client. Public configuration uses the existing atom registry and query lifecycle.

### Request diagnostics

Tracing logs declared failures with `RPC failure` and their tag, and defects with `RPC defect`. Interrupt-only causes emit `RPC interrupted` at debug instead, with `rpc.method`, `requestId`, the `rpc.duration` log span and the same redacted payload. The RPC trace span carries `rpc.interrupted: true`; Effect exports interruption with an unset span status. Completed and failed RPCs receive no interruption marker. The diagnostic payload masks nested credential-shaped keys and Effect `Redacted` values. Credential-shaped strings, such as bearer tokens, URL passwords and sensitive `key=value` text, are masked too. Strings retain at most 2,048 characters before a truncation marker; collections retain at most 50 entries with a marker for the remainder, and binary values become size summaries.

`appHost` derives sensitive field names from the served RPC group's payload, success, error, defect and middleware error schemas, including nested schemas and the elements a streaming RPC such as `$changes` delivers. Use `Schema.Redacted(...)`, `Schema.RedactedFromValue(...)`, or annotate a field with `sensitive: true`. The host applies each RPC's schema-derived names to that RPC's diagnostics and failures, even when a diagnostic contains an unwrapped value. A defined module's success comes from its generated wire, which restates a plain object's fields without annotations but imports an exported Schema class that `run` returns, so the class's marks count for every RPC whose success carries it, its module's `$changes` included, and a restated field never counts as public. Decode a raw read, such as a `readSql` aggregate or join, with an exported Schema class and mark its fields there. A name the class marks is also masked in that RPC's failures sent to the browser, so a declared rejection that must show the value uses a different field name. A module's `$changes` carries every query's success, so through a live subscription every query's rejections lose that field, while a direct call of a query whose own success does not carry the class answers it whole. Every repository built while the host starts, through `makeRepository`, declares its model to that host, including one that a deferred `application` Effect builds itself with `Layer.build`, and the names of the model's sensitive fields apply to every RPC and every diagnostic like `config.sensitiveKeys`, before the host serves its first request. A repository made inside a handler declares its model only when it runs, after the RPC failure masks are compiled; build repositories in Layers. The host also collects each model whose field is marked with `owner` from `@shivaedev/sql/owner.ts`, through sql's `collectRepositoryModels`, from the same repositories, and an operation it serves reads them with their tables and owner columns through `(yield* RepositoryModels).owned`. Keep `config.sensitiveKeys` for values that only jobs handle or third parties produce, which neither a repository model nor a returned class describes. Application-wide keys configured below apply to every RPC. Add other exact, case-sensitive names once in `config.sensitiveKeys`:

```ts
import { Schema } from "effect";

const Contact = Schema.Struct({
	deliveryAddress: Schema.String.annotate({ sensitive: true }),
	recoveryCode: Schema.RedactedFromValue(Schema.String),
});

const Server = appHost({
	group: Api,
	handlers: Handlers,
	sessions,
	config: { sensitiveKeys: ["customerReference"] },
});
```

Different methods can use `state` privately and publicly in the same group. Within one method, logs and traces do not retain schema identity, so startup refuses a sensitive field name that also appears as public data in that method's payload, success, error, defect or middleware error schemas. The error names both schema paths, including nested fields and encoded names. Rename one field or give both fields the same sensitivity before starting the host. Model names and a module's generated success take no part in this check; a module's payload can mark a name sensitive that its generated success also names. This prevents redaction of a public literal-union failure field from breaking native client decoding.

Use `Contact` in `Api`'s RPC schemas. A `sensitive: true` annotation also applies to a checked schema, such as `Schema.String.check(Schema.isMinLength(1)).annotate({ sensitive: true })`, and to checks or groups nested inside other check groups. Values under the declared names become `<redacted>` in host log messages and annotations, failure and defect payloads sent to RPC clients, causes passed to installed error reporters, and exported trace attributes, events, links and resource attributes. Nested structured values follow the same policy before trace serialization. A field containing sensitive array items or record values is masked as a whole. `Schema.encodeKeys` and other schema encoders carry sensitivity to their declared output names, including chains of renamed fields. The host propagates encoded names and enclosing-field protection within each schema until its key set stops growing, then combines the policies for that method. Sensitivity is checked throughout each transformation's source subtree, including fields named in `config.sensitiveKeys`. Policy derivation does not execute encoder callbacks: their field provenance is unknown, so every declared output field of a sensitive source is treated as sensitive, including every union branch, otherwise public fields and error discriminators. When a sensitive source encodes to a scalar, its enclosing field is masked as a whole. Sensitive error tags are masked before tracing copies them into the `rpc.failure` log annotation. Native RPC protocol tags remain intact. An `Error` retains its message, stack and cause in redacted form. If `message` or `name` is sensitive, its stack is masked too, including stack headers encoded by `Schema.Defect({ includeStack: true })`. Successful RPC responses retain their application data. Error schemas consumed by native clients must accept the redaction marker for sensitive fields; a constrained string, numeric or collection field may otherwise fail client decoding after masking.

A sensitive error encoded to a top-level scalar or record has no fixed output field name to mask. The host replaces that entire failure value with `<redacted>`. This decision follows each RPC schema, so other methods' failures and successful results retain their application data. Client wire-error schemas must accept the string marker in place of that error. Wire masking preserves public collection entries, deeply nested values and long text; diagnostic collection, depth and string limits apply to logs and diagnostic copies, not client failure data.

Diagnostic failure, defect and interruption reasons are rebuilt with sanitized annotations. When `stack` is sensitive, native `Cause.StackTrace` and `Cause.InterruptorStackTrace` annotations are omitted before reporters or trace exporters receive the cause. Other annotations and interruption identities are preserved. Public native stack frames keep callable stack suppliers and valid parent links; a truncated parent chain ends with `undefined` so reporters and trace exporters can still format it.

The shared errors policy also masks `db.user`, `db.user.name` and `db.connection_string` in logs, error reports and exported traces. It matches field names, not arbitrary occurrences of their values in prose. Free text uses credential-shaped string, key-assignment and URL rules; it does not scan for personal data. Keep sensitive values out of ordinary prose and span names.

For native RPC serialization, `yield* schemaSensitiveKeys(group, extraKeys)` from `@shivaedev/errors/schemaSensitiveKeys.ts` obtains a key predicate with `forRpc(tag)` and `maskFailure(tag: string | undefined, reason: "Fail" | "Die")`. The Effect can fail with `SensitiveFieldConflict` from `@shivaedev/errors/schemaFieldScope.ts`; `appHost` reports this typed failure during Layer startup, with every conflicting field in the group in its `conflicts` array and message. Each entry contains `field`, `publicSchema` and `sensitiveSchema`. Within an Effect that provides `RpcSerialization`, call `yield* redactingRpcSerialization(sensitive)`. The serializer correlates request tags and response IDs, including batches, and uses the validated schema policy to mask failures within their declared wire shapes. Incompatible masks fail policy definition with `InvalidRedactionMask` from `@shivaedev/errors/wireMask.ts`, before the host listens; supply a constant `redactionMask` annotation on a constrained sensitive schema when its generic mask cannot decode. Unassociated defects use the conservative policy across the host's defect schemas.

The masking primitives, `redact`, `redactWire`, `redactRecord`, `redactText`, `redactUrl`, `redactCause`, `schemaSensitiveKeys` and `isSensitiveKey`, live in [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme).

For a native RPC server composed without `appHost`, `requestTracingLayer({ sensitive })` from `@shivaedev/identity/server/tracing.ts` accepts a key predicate; `isSensitiveKey` from `@shivaedev/errors/sensitive.ts` supplies the default credential rules. `redactingErrorReporter(reporter, sensitive?)` from `@shivaedev/errors/redactCause.ts` wraps an Effect error reporter and passes it redacted failure and defect causes while preserving reporting hints such as severity and redacted attributes.

### Fetch API routes

`fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` exists only to mount a library's Fetch API handler, a `(request: Request) => Promise<Response>`, as a native route. A handler written in Effect is a native `HttpRouter` route instead, and reads its body with `readBoundedBody` from `@shivaedev/http/server/boundedBody.ts`, as [the http guide](https://github.com/ShivaeDev/platform/tree/main/packages/http#reading-request-bodies-on-a-native-route) shows.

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

`hooks.handler` is the library's Fetch handler. The callback receives the Fetch `Request` and, as its second argument, the `ClientAddress` that `@shivaedev/http` resolves for it. Inside `appHost`'s `routes`, the request body is bounded by the host's `maxBodySize` and answers 413 beyond it, and the client address follows the host's `TRUSTED_PROXY` and `AUTH_CLIENT_IP_HEADER`, the same settings Better Auth's client IP uses: an untrusted peer's `forwarded`, `x-forwarded-for` and `x-real-ip` headers and the configured header are removed before the handler sees the request, and a trusted proxy's configured header, `x-forwarded-for` by default, yields the rightmost untrusted hop as a `forwarded` address. Browser error and trace reports are rate limited per client address resolved the same way. Interrupting the route, such as when the client disconnects, aborts `request.signal`, so a `fetch` the handler passed that signal to stops too.

### Calling outside APIs

Use Effect's HTTP client with the status, pagination and bounded body helpers of [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme).

### Promise callers: one application runtime

Build the application Layer once. `withCurrentServices(evaluate)` returns an Effect that runs a Promise callback with the calling fiber's services, so the callback's own `runPromise` calls on the same runtime see them across awaits:

```ts
import { Context, Effect, Layer } from "effect";
import { makePlatformRuntime } from "@shivaedev/server/adapters/makePlatformRuntime.ts";

class Greeting extends Context.Service<Greeting, string>()("app/Greeting") {}

const runtime = makePlatformRuntime(Layer.succeed(Greeting, "application"));
const base = await runtime.runPromise(Greeting);
const request = await Effect.runPromise(
	runtime
		.withCurrentServices(async () => {
			await Promise.resolve();
			return runtime.runPromise(Greeting);
		})
		.pipe(Effect.provideService(Greeting, "request")),
);
await runtime.dispose();
```

`base` is `"application"` and `request` is `"request"`. The application's resource Layer is acquired once across calls. An explicit `developmentCacheKey` shares a runtime between calls with that key during development. Each key belongs to one application runtime definition. A callback that throws or rejects fails the Effect with `Cause.UnknownError`, whose `cause` is the original error.

Promise code that holds a `Context` runs the handoff with `Effect.runPromiseWith(services)(runtime.withCurrentServices(evaluate))`. Inside a callback, `currentServices()` returns the services it runs with, such as for a library hook that must reach them without an Effect; outside any callback it returns `undefined`.

A nested `withCurrentServices` call runs with the whole environment of its own fiber. Started through the runtime's `runPromise`, that environment already holds the outer call's services, so the inner callback inherits them and sees only its own overrides replaced; the outer services return once it ends.

### Node subscriptions: combine cancellation and clean up

A native RPC host serves what `appHost` serves through two pieces. `yield* servedGroup(group, websocket)` from `@shivaedev/server/servedGroup.ts` returns the `group` to serve, with the read policy guard and the command guard in place, and the `guards` Layer to provide: a host with `websocket: false` refuses `$changes` calls with `WebSocketRequired`, as `appHost`'s HTTP route does. `servedHandlers(group, handlers, buildVersion?)` from `@shivaedev/server/servedHandlers.ts` adds the group's change stream, the host version and live sync to the application's handlers; the change stream depends on the ordinary handlers because a subscription runs the authorized query to produce its first result. `appHost` composes both itself.

A long-lived response can receive cancellation from a Web request, a procedure and its underlying Node connection:

```ts
import type { IncomingMessage } from "node:http";
import { nodeSubscriptionSignal } from "@shivaedev/server/subscriptionSignal.ts";

export async function consumeSubscription(
	request: Request,
	nodeRequest: IncomingMessage,
	procedureSignal: AbortSignal,
	consume: (signal: AbortSignal) => Promise<void>,
) {
	const subscription = nodeSubscriptionSignal({
		nodeRequest,
		request,
		signals: [procedureSignal],
	});
	try {
		await consume(subscription.signal);
	} finally {
		subscription.dispose();
	}
}
```

The signal aborts on an additional signal, socket close, incomplete request close or an already destroyed connection. Normal completion of a request does not abort a continuing response. Without an explicit `nodeRequest`, the helper can read one from an srvx Web request's `runtime.node.req`. `dispose()` removes Node listeners and can be called repeatedly.

### Stories against a child host

`hostProcess(options)` from `@shivaedev/test-kits/host/process.ts` is a scoped kit for an application's real Node host process. It starts `options.module` on the parent's Node through `@shivaedev/command`, with `args`, `cwd`, an explicit child environment in `env` and Node flags in `execArgv`, so it needs `ChildProcessSpawner` from `effect/process`, for example `NodeServices.layer` from `@effect/platform-node/NodeServices`. Parent and child talk over `@shivaedev/command`'s channel on file descriptor 3, and the kit waits for the child's readiness message there; stdout is discarded and stderr is written to the parent's stderr. Closing the owning Effect scope kills the child and waits for its exit. `stop()` does the same when a story needs to restart the host sooner.

In the child entry point, build the app host Layer, then run `reportHostReady` from `@shivaedev/test-kits/host/processChild.ts` with that Layer's context. It reads `HttpServer`, reports the listening URL and process ID over the channel, and fails if the parent opened no channel. The child must install its signal handlers before reporting readiness. After a handler finishes its work, run `acknowledgeHostSignal(signal)` from the same module. `signal(signal)` in the parent sends the OS signal and waits for that signal's acknowledgement on the channel. Deliver signals sequentially, using signals the child handles; signals that kill or suspend a process cannot be acknowledged.

For a restart story, pass the current host's `stop()` Effect as the replacement's `beforeStart` option. In the replacement child, run `awaitHostStart` from `@shivaedev/test-kits/host/processChild.ts` before building the app host Layer. This handshake lets the replacement finish loading its modules while the current host still serves requests. The parent runs `beforeStart` after the child reports preparation, then releases the child with `SIGUSR2` and waits for normal readiness. Reserve that signal until `awaitHostStart` completes.

Wrap the kit in the application's story vocabulary:

```ts
import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hostProcess } from "@shivaedev/test-kits/host/process.ts";

const host = storyKit({
	name: "application host",
	clock: "test",
	stages: [],
	create: () => hostProcess({ module: new URL("./host.ts", import.meta.url) }),
	verbs: (process) => ({
		health: process.health,
		headers: process.headers,
		reload: () => process.signal("SIGUSR2"),
	}),
});

host.it("the running application answers health checks", [], function* ({ health }) {
	expect(yield* health()).toMatchObject({ status: 200, body: "" });
});
```

`health()` requests `/health` and returns `{ status, body, headers }`. `headers(path)` returns the named path's response headers as a lowercase-keyed record. Both use real HTTP and leave redirects visible. The host's normal health semantics apply: reachable PostgreSQL produces 200; a host without a database produces 503. `url` and `pid` identify the ready child. Launch, signal and HTTP failures use the typed `HostProcessError` from `@shivaedev/test-kits/host/ProcessError.ts`, with `operation` and the original `cause`. A child exit before readiness or signal acknowledgement fails the waiting action. A live child that never reports the expected message stays pending until its owning story is interrupted or times out.

For lifecycle observations, acquire `hostProcessReadouts` from `@shivaedev/test-kits/host/processReadouts.ts` in the child before reporting readiness. Keep its scope open until shutdown reporting finishes. Wrap a running Effect with `readouts.work(name, effect)` and a finalizer's Effect with `readouts.finalizer(name, effect)`. These wrappers observe the Effects the application runs; they do not discover uninstrumented work or finalizers. The parent's `activeWork()` returns names in start order, removing each item when it ends, including interrupted work and overlapping items with the same name. `finalizers()` returns names in completion order.

Wrap disposal of the host scope or runtime with `readouts.shutdown(dispose)`, then acknowledge the application's shutdown signal. `shutdownDuration()` returns `null` before shutdown completes and elapsed milliseconds afterwards, including finalizer time. The parent retains the completed shutdown's readouts after the child process and its owning scope close; `activeWork()` then returns the work that was active when shutdown began. Forced termination without a completed shutdown report cannot provide these observations.

To run the child against PostgreSQL, pass a redacted `databaseUrl` to `hostProcess`. The kit gives the child that URL through `DATABASE_URL`; the child must use that setting. This mode uses the explicit `env` record plus `DATABASE_URL` as the child's environment.

### PostgreSQL server settings

Every `appDatabase`, database-backed `appHost` and `workerHost` requires `postgresSettings`. Omitting the declaration is a TypeScript error; `{}` explicitly requests no server changes. The declaration uses PostgreSQL names and string values, separate from client pool options such as `config.maxConnections`.

```ts
import { appDatabase } from "@shivaedev/server/appDatabase.ts";

const Database = appDatabase({
	migrations: { loader: migrations },
	postgresSettings: {
		shared_buffers: "32MB",
		max_connections: "50",
		jit: "off",
		idle_in_transaction_session_timeout: "10min",
	},
});
```

The host applies the declaration only inside a Railway deployment, detected by the nonempty `RAILWAY_REPLICA_ID` that Railway supplies to each deployed replica ([Railway variables](https://docs.railway.com/reference/variables)). It writes the declared values before the first migration runs, outside any migration transaction. `railway run` service variables alone do not enable settings; a replica ID is required. Destination port 55432 is always excluded, even with every Railway variable set, so local stories, test-sql, `pnpm dev` and scripts cannot change the shared development server. Keep one declaration in the app; hosts delegate this decision to SQL’s applier.

SQL's [settings applier](https://github.com/ShivaeDev/platform/tree/main/packages/sql#postgresql-server-settings) reads `pg_settings` and writes with `ALTER SYSTEM SET` only the values that differ from the live ones. Numeric, memory, time and boolean values compare by meaning, so a declared `1s` matches a live `1000 ms` and leaves the cluster untouched. After a write it reloads the configuration, so a setting that needs no restart takes its new live value. Startup logs each written setting that awaits a PostgreSQL restart with the value it will take. In this example, `shared_buffers` and `max_connections` wait for the next PostgreSQL redeploy or image update. `idle_in_transaction_session_timeout` ends sessions left in an open transaction without terminating idle LISTEN connections.

Railway's template connects as the `postgres` superuser. Its wrapper appends `max_connections = 500` only when no such line exists in `postgresql.auto.conf`, so an `ALTER SYSTEM` value survives a restart. On a non-superuser deployment, or a refused setting, the host warns with the setting name, live value and wanted value and continues starting. The database operator must apply settings the app cannot change. Server settings apply to the entire PostgreSQL cluster; all apps sharing it must agree on the declaration.

### API

Import the module that defines the name; there is no package-root entry. Paths below follow `@shivaedev/server/`.

| Module                                                                          | Names and purpose                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `appHost.ts`                                                                    | `appHost`, `AppHttpHostOptions`: scoped HTTP host without a SQL pool, with loopback defaults and optional proxy trust.                                                                                                                                        |
| `appDatabase.ts`                                                                | `appHost`, `appDatabase`, `DatabaseConfig`: database-backed host and PostgreSQL composition with migrations, Reactivity and contract's `LiveServer`.                                                                                                          |
| `workerHost.ts`                                                                 | `workerHost`, `WorkerHostConfig`: scoped PostgreSQL, services and job workers with the host's redaction and OTLP export.                                                                                                                                      |
| `setupDatabases.ts`                                                             | `setupDatabases()`: prepare the local development and test databases.                                                                                                                                                                                         |
| `adapters/development.ts`                                                       | `development({ server, worker?, conditions? })`, `runDevelopment(options)`: run the server, the worker if there is one, and Vite in watch mode.                                                                                                               |
| `rpc-server/publicConfigLayer.ts`                                               | `publicConfigLayer(declaration, path?)`: serve a `publicConfig` declaration from native Config.                                                                                                                                                               |
| `localTracing.ts`                                                               | `localTracing(options?)`: scoped local SQLite spans and correlated logs with configurable attribute indexes.                                                                                                                                                  |
| `otlpTracing.ts`                                                                | `otlpTracing`: redacting Railway OTLP export of spans, logs and error reports for a process composed without `appHost` or `workerHost`.                                                                                                                       |
| `RedactionPolicy.ts`                                                            | `RedactionPolicy`: provide the app's diagnostic key predicate derived by errors.                                                                                                                                                                              |
| `redactingDiagnostics.ts`, `redactingTracer.ts`, `redactingRpcSerialization.ts` | `redactingDiagnostics(sensitive)`, `redactingTracer(sensitive)`, `redactingRpcSerialization(sensitive)`: compose native diagnostic and NDJSON boundaries. `redactingRpcSerialization` reads `RpcSerialization` from the Effect environment.                   |
| `migrationsIn.ts`                                                               | `migrationsIn(directory)`: an `AppModule` `migrations` value that loads the `migrations` folder in `directory` under Node.                                                                                                                                    |
| `applicationServices.ts`                                                        | `applicationServices<Services>()`: name in an `AppModule` the services the host's deferred `application` provides.                                                                                                                                            |
| `adapters/makePlatformRuntime.ts`                                               | `makePlatformRuntime(layer, { developmentCacheKey? })`, returning a `PlatformRuntime` whose `withCurrentServices(evaluate)` is an Effect failing with `Cause.UnknownError`; `PlatformRuntimeOptions`, `PlatformRuntimeServices`, `PlatformRuntimeBuildError`. |
| `subscriptionSignal.ts`                                                         | `nodeSubscriptionSignal({ nodeRequest?, request?, signals? })`, returning `{ signal, dispose }`.                                                                                                                                                              |
| `servedGroup.ts`, `servedHandlers.ts`                                           | `servedGroup(group, websocket)`, `servedHandlers(group, handlers, buildVersion?)`: the served group, guards and handlers `appHost` composes, for a native RPC host.                                                                                           |

### Install, setup and limits

```sh
pnpm add @shivaedev/server effect
```

Effect is the only required peer. `adapters/makePlatformRuntime.ts`, `subscriptionSignal.ts` and `rpc-server/publicConfigLayer.ts` work without the optional peers; a module's import path is its path under `src/`. Every module is server code: the runtime uses Node's `AsyncLocalStorage`, and browser code imports contracts from `@shivaedev/contract`, identity declarations from `@shivaedev/identity` and error schemas from `@shivaedev/errors` instead.

Install the optional peers for the selected integration:

| Integration                       | Additional peers                          |
| --------------------------------- | ----------------------------------------- |
| `appDatabase.ts`, `workerHost.ts` | `@effect/platform-node`, `@effect/sql-pg` |
| `appHost.ts`                      | `@effect/platform-node`                   |
| `adapters/development.ts`         | `@effect/platform-node`                   |
- The package needs Node 24 or newer.
- `appHost` adds tracing last on its server-side copy of the group. When composing a native RPC server directly, add `RequestTracing` last on the group so it wraps authentication too; see the [native-server example](https://github.com/ShivaeDev/platform/blob/main/docs/framework/request-context.md#request-id-identity-and-logging). Middleware outside that tracing boundary is responsible for its own diagnostics.
- Redaction recognizes declared field names and common credential shapes. Mark sensitive fields in RPC schemas and configure extra names once with `config.sensitiveKeys`. Keep sensitive values out of ordinary prose.
- A development cache key applies only under `NODE_ENV=development` or `test`; in a deployment, unset `NODE_ENV` and `staging` included, it is ignored. The application owns runtime disposal.

The [framework request-context guide](https://github.com/ShivaeDev/platform/blob/main/docs/framework/request-context.md) explains the browser and native-client Origin choices.
