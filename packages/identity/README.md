# @shivaedev/identity

Request identity for Effect RPC servers: who is calling, through which transport, with which permissions. Shared contracts declare the middleware, the server resolves sessions through a provider and an Origin policy, and handlers read a typed `Identity`.

## Why you want this

Every RPC that touches a user's data needs the same answers before its handler runs: is there a session, may this origin use it, does the user hold the permission this operation needs. Writing those checks per handler spreads authentication across the codebase and makes one forgotten check a security hole. Here the contract declares the requirement once and the type system refuses a handler that reads `Identity` without it.

```ts
import { Effect, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Identity } from "@shivaedev/identity/identity.ts";
import { Authenticated } from "@shivaedev/identity/middleware.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";

export const Account = RpcGroup.make(Rpc.make("WhoAmI", { success: Schema.String })).middleware(Authenticated);

export const Handlers = rpcHandlers(Account, {
	WhoAmI: () =>
		Effect.gen(function* () {
			const identity = yield* Identity;
			return identity.id;
		}),
});
```

The browser imports `Account` as it is; the server supplies the session middleware, and the client's failure type gains `Unauthorized`, `AuthUnavailable` and `Forbidden`.

## Using it

### How to think about it

Application-host query subscriptions return their first authorized value on the stream after registering read keys. Raw consumers handle `Result` alongside later hints and typed denials. Session revocation continues to end established subscriptions through the same session checks.

There are three parts to an authenticated RPC boundary:

1. **The shared contract** names the middleware tags (`Authenticated`, `MaybeAuthenticated`, `AuthenticatedUser`, permission middleware) and the request-local services they provide. These modules are browser-safe, because the client imports the contract.
2. **The server composition** implements the tags with Layers from `server/`. A session provider resolves a session; an Origin policy decides whether its request may reach that provider; request tracing supplies a request id and diagnostic context.
3. **The feature handler** reads `Identity`, `OptionalIdentity`, `SessionUser` or `RequestId` and runs application code. Authentication supplies a user id. Authorization still decides whether that user may perform this operation.

An **Origin policy** is a function of the transport request's origin, headers and RPC name. A **session provider** returns `Option<Session>` or fails with `AuthUnavailable`; a session carries `user.id`. These are application inputs, not a second authentication framework. Better Auth is the supported provider, mounted through `server/better-auth/`.

### Declared request subjects

A **subject** is the account whose data this request acts on. The actor remains the session user. `Subject` from `@shivaedev/identity/subject.ts` provides `{ id: SubjectId }`, where `SubjectId` is a branded string. `selfSubject` resolves it from the session, ignoring account-selection headers. It also provides `Identity` and `SessionUser`. A `defineService` that needs the caller declares those services in `requires`, yields them in its operations and registers its Layer in the host's `requestServices` slot. The host builds it after session middleware, once per RPC call. Its callers yield the service and call its methods without providing dependencies or passing the acting user's id. Global services yield global dependencies; caller-dependent services belong in the request slot.

```ts
import { Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { selfSubject, Subject } from "@shivaedev/identity/subject.ts";
import { accountWire } from "#generated/modules/account/Account.ts";

const Save = command("save", {
	payload: { title: Schema.String },
	*run({ title }) {
		const { id } = yield* Subject;
		return `${id}: ${title}`;
	},
});
export const Account = defineModule({ name: "account", operations: [Save], subject: selfSubject, wire: accountWire });
```

For delegation, use `accountSubject` with an application permission and a typed refusal:

```ts
import { Schema } from "effect";
import { permission } from "@shivaedev/access/permission.ts";
import { accountSubject } from "@shivaedev/identity/subject.ts";

const EditAccount = permission("accounts.edit");
class CannotActForAccount extends Schema.TaggedError<CannotActForAccount>()("CannotActForAccount", { account: Schema.String }) {}
const delegated = accountSubject({
	permission: EditAccount,
	refusal: CannotActForAccount,
	deny: (account) => new CannotActForAccount({ account }),
});
```

Pass `subject: delegated` to the contract. A delegated call selects the account with the `x-platform-subject` header of its own RPC message, which a bound client sets from the `subject` option (see [contract's declared subjects](https://github.com/ShivaeDev/platform/tree/main/packages/contract#whose-account-a-request-acts-on)); without one, the guard falls back to that header on the transport, such as a Node client's WebSocket upgrade, and omitting both selects the session account. The subject is the only header the guard takes from the message: the session, Origin, cookies and authorization still come from the transport, so a message cannot forge them. Because each call carries its own subject, one socket, including a browser's or Capacitor app's first-frame bearer socket, serves the actor's own data and any number of subjects at once. Acting on another account requires the named permission's `any` grant. An `own` grant does not authorize another account. A refusal reaches the native client as the declared error instance before the handler runs. Every stream, including a live query's changes stream, rechecks at the session's `streamRevalidationInterval` (30 seconds by default) with its own subject: the recheck looks the session up again, shared by every stream on the same socket, and repeats the permission check for that stream's subject, so a stream whose grant was withdrawn ends with the declared refusal. Reruns after a change keep the stream's subject. `Identity` and `SessionUser` still describe the actor when `Subject` describes another account. The session provider must supply the `SessionUserSchema` profile fields, as for `AuthenticatedUser`.

#### Module delegation

When an application decides who may act for whom, such as "a coach may read an assigned client's data in these modules but change none of it", declare the delegation once with `delegatedSubject` and name it as the `subject` of each module it covers. The declaration is browser-safe; it names the service that answers for it and the typed refusal a client receives:

```ts
import { Schema } from "effect";
import { delegatedSubject } from "@shivaedev/identity/subject.ts";

export class NotYourClient extends Schema.TaggedError<NotYourClient>()("NotYourClient", { client: Schema.String }) {}
export const actsAsCoach = delegatedSubject({
	service: "app/CoachDelegation",
	refusal: NotYourClient,
	deny: (client) => new NotYourClient({ client }),
});

export const Training = defineModule({ name: "training", operations: [Plan, SavePlan], subject: actsAsCoach, wire: trainingWire });
```

On the server the application answers one question with a service whose id is the declaration's `service`. Its `allows` operation receives a `DelegationRequest`, `{ subject, module, operation, kind }`, and returns whether the actor may make that call; it may fail with an identity failure, such as `AuthUnavailable`, or the declared refusal. It reads the actor from `CurrentViewer` in `@shivaedev/contract/readPolicy.ts`, which the guard sets to the actor for each question; `CurrentViewer` is a reference, so the service lists only its own dependencies in `requires` and is registered once in the host's `services`:

```ts
import { Effect, Option } from "effect";
import { SqlClient } from "effect/sql";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import type { DelegationRequest } from "@shivaedev/identity/subject.ts";

export const allows = Effect.fn("CoachDelegation.allows")(function* ({ kind, subject }: DelegationRequest) {
	const coach = yield* CurrentViewer;
	if (Option.isNone(coach) || kind === "write") {
		return false;
	}
	const sql = yield* SqlClient.SqlClient;
	const assigned = yield* sql`select 1 from coach_assignments where coach = ${coach.value.id} and client = ${subject}`.pipe(Effect.orDie);
	return assigned.length > 0;
});
```

The service module is an ordinary `defineService({ id: "app/CoachDelegation", requires: [SqlClient.SqlClient], initialize: Effect.void, methods: () => ({ allows }) })`. The declaration's service is a requirement of the host, so the compiler rejects a host that serves a module naming `actsAsCoach` without that service's Layer; a host built anyway fails to start with `DelegationRuleMissing`, whose message names the service id to add to the host's services.

The guard never asks when the subject is the actor: the actor's own data on the same socket always works. Otherwise it derives `kind` from the RPC at run time: a query, a live query's changes stream and any other stream are `read`, a command is `write`, and an RPC no contract marked counts as `write`. `module` and `operation` name the call. When `allows` returns `false`, the call fails with the declared refusal before the handler runs. A check that only one operation needs stays in that operation's handler and applies on top of the module's rule.

Reads need no extra read policy: a query's read policy still sees the actor as `CurrentViewer`, so the default `signedIn` policy serves an approved subject, and the handler reads the client's data through `Subject`. A query whose policy compares the payload or viewer with an owner refuses a delegated actor as it did before.

Each stream asks the rule again at every recheck, with its own subject. A delegated live query's changes stream also asks before each update it sends with data, so once the rule says `false` the stream ends with the declared refusal instead of delivering the next change. Between the revocation and the next change or recheck, the stream delivers nothing new and its client keeps showing the last result it had; a change whose rerun had already passed the question when the revocation committed can still arrive. An application stream other than a live query's changes stream is asked only at the recheck, every `streamRevalidationInterval` (30 seconds by default), and keeps sending until then.

`appHost` installs `subjectResolverLayer()` from `@shivaedev/identity/server/subjectResolverLayer.ts` for session hosts. Custom native RPC hosts provide that Layer with their `SessionPolicy` and install `subjectLayers(group)` from `@shivaedev/contract/subjectLayers.ts` when building the native RPC server. The subject declaration includes authentication failures in the client's error type; it needs no separate authentication middleware.

### Account preferences and logical days

`AccountPreferences` exposes authenticated `get`, `set` and `capture` operations for the caller's timezone, locale and units (`metric` or `imperial`). `set` replaces all three values. `capture` only creates a missing record, preserving saved preferences on subsequent sign-ins. An account without a record reads `UTC`, `en` and `metric`. The module uses `selfSubject`, so a caller cannot select another account with a subject header. `AccountPreferenceValues`, `AccountTimezone` and the `accountPreferenceKeys` collection come from `@shivaedev/identity/accountPreferenceValues.ts`.

`AccountPreferences` from `@shivaedev/identity/AccountPreferences.ts` is a defined module, which is server code: register it as `module: AccountPreferences` in an `AppModule` with `accountPreferencesStore` from `@shivaedev/identity/server/account-preferences/store.ts` as its services, and apply `accountPreferencesMigration` from `@shivaedev/identity/server/accountPreferencesMigration.ts` as one of its numbered migrations. The store needs only the application's `SqlClient`. The host supplies subject middleware as for other subject contracts, and each operation reads the authorized account from `Subject`. Browser code imports the client contract under the same name from `@shivaedev/identity/generated/AccountPreferences.ts`, which holds no server code:

```ts
import { Migrator } from "effect/sql";
import { AccountPreferences } from "@shivaedev/identity/AccountPreferences.ts";
import { accountPreferencesStore } from "@shivaedev/identity/server/account-preferences/store.ts";
import { accountPreferencesMigration } from "@shivaedev/identity/server/accountPreferencesMigration.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const preferencesModule = {
	migrations: { loader: Migrator.fromRecord({ "0005_account_preferences": accountPreferencesMigration }) },
	module: AccountPreferences,
	services: accountPreferencesStore,
} satisfies AppModule;
```

To capture a client's defaults, enable `{ accountPreferences: true }` in `betterAuthMount` and install the Better Auth client plugin from `@shivaedev/identity/client/preferencesPlugin.ts`, which holds no server code:

```ts
import { createAuthClient } from "better-auth/client";
import { preferencesPlugin } from "@shivaedev/identity/client/preferencesPlugin.ts";

export const auth = createAuthClient({ plugins: [preferencesPlugin()] });
```

The client sends its `Intl.DateTimeFormat` timezone and locale to the auth mount in the `x-platform-account-timezone` and `x-platform-account-locale` headers, whose names `accountPreferenceHeaders` from `@shivaedev/identity/accountPreferenceHeaders.ts` exports. It sends them only where a global `window` exists, as in a browser, a WebView or React Native, so a server-side auth call does not report the server's zone. A successful first sign-in captures those values with metric units. After redirect-based sign-in, the client's first `getSession` captures them. Missing or invalid timezone data leaves preferences uncaptured; a later session can capture them. A bundled native shell installs the same plugin (see [Bundled native clients](#bundled-native-clients)). Clients without a Better Auth client can call the `capture` contract with their own defaults.

`AccountClock` from `@shivaedev/identity/server/account-clock/service.ts` answers which logical day it is for any account. It is a global service: its Layer requires `AccountPreferencesStore` and `AccountDayStart`, not `Subject`, and each call reads the named account's saved timezone, so a request, a roster of many accounts, an RPC without a subject and a worker job use the same clock. Register its Layer once in global `services`, beside the store it reads. Configure `AccountDayStart` from `@shivaedev/identity/server/account-clock/settings.ts` in minutes after local midnight; it defaults to zero and accepts integers from 0 through 1439. The same module exports `LogicalDay`.

```ts
import { Effect, Layer } from "effect";
import { Migrator } from "effect/sql";
import { AccountPreferences } from "@shivaedev/identity/AccountPreferences.ts";
import { AccountClock } from "@shivaedev/identity/server/account-clock/service.ts";
import { AccountDayStart } from "@shivaedev/identity/server/account-clock/settings.ts";
import { accountPreferencesStore } from "@shivaedev/identity/server/account-preferences/store.ts";
import { accountPreferencesMigration } from "@shivaedev/identity/server/accountPreferencesMigration.ts";
import { Subject } from "@shivaedev/identity/subject.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const preferencesModule = {
	migrations: { loader: Migrator.fromRecord({ "0005_account_preferences": accountPreferencesMigration }) },
	module: AccountPreferences,
	services: AccountClock.layer.pipe(Layer.provide(Layer.succeed(AccountDayStart, 240)), Layer.provideMerge(accountPreferencesStore)),
} satisfies AppModule;

const today = Effect.gen(function* () {
	const clock = yield* AccountClock;
	const account = (yield* Subject).id;
	return yield* clock.dayRange(account, yield* clock.logicalDay(account));
});
```

The registration provides the store to the clock and to the module's operations at once. A self read passes `(yield* Subject).id`, a read that already takes its owner passes that id, and a roster asks once per account. Each call that cannot read the account's preferences fails with `AuthUnavailable`, in the call's own error channel, and `dayRange` also fails with `SchemaError` when `day` is not an ISO calendar date. A contract's subject or identity middleware already declares `AuthUnavailable`; a native query without either declares `rejections: { AuthUnavailable }`.

`logicalDay(account, instant)` returns the account's ISO calendar date; omitting the instant uses Effect's current clock. An account without saved preferences reads `UTC`. `dayRange(account, day)` returns UTC `DateTime` values `{ start, end }`, with an inclusive start and exclusive end. Endpoints are constructed separately in local calendar time: a 04:00 New York day spanning spring DST lasts 23 hours, and one spanning autumn DST lasts 25 hours. The exact boundary belongs to the new logical day. Applications use `timestamp >= start && timestamp < end` when grouping records. Day starts within a DST gap use Effect's compatible disambiguation (later in a gap, earlier in an overlap).

`days(account, { from, to })` answers a window of logical days for a trend query. `from` and `to` are inclusive ISO calendar dates. It returns `start` and `end`, the window's UTC bounds, and `days`, each day's `{ day, start, end }` computed exactly as `dayRange` computes one day. `table(alias)` turns those days into a SQL fragment, `(values ...) as alias(day, starts_at, ends_at)`, typed `date`, `timestamptz` and `timestamptz`. Join a `timestamptz` column to it with `>= starts_at` and `< ends_at` to group rows by the account's logical day. PostgreSQL never re-reads the timezone or the day start, so it groups each row into the day `logicalDay` answers for its instant, across DST changes and day starts inside a DST gap. A `left join` from the fragment also returns days without rows:

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { AccountClock } from "@shivaedev/identity/server/account-clock/service.ts";

const notesPerDay = Effect.fn("Notes.perDay")(function* (account: string) {
	const sql = yield* SqlClient.SqlClient;
	const window = yield* (yield* AccountClock).days(account, { from: "2026-03-01", to: "2026-03-14" });
	const days = yield* window.table("days");
	return yield* sql`
		select days.day::text as day, count(notes.id)::int as notes
		from ${days}
		left join notes on notes.author = ${account} and notes.created_at >= days.starts_at and notes.created_at < days.ends_at
		group by days.day order by days.day`;
});
```

A window holds at most 366 days. An inverted or longer range fails with `DayWindowLimit` from `@shivaedev/identity/server/account-clock/DayWindowLimit.ts`, whose message names the limit, and a date that is not an ISO calendar date fails with `SchemaError`.

### Once per application: contracts and session policy

Declare authentication middleware for actor-only boundaries. When a request acts on an account's data, declare its subject on the contract instead of accepting an owner id and checking it in each handler.

Provide one `SessionPolicy` Layer as the host's `sessions` input. Middleware, permission routes and session resolution read that service from the Effect environment. With Better Auth, [mount it](#mount-better-auth) with the application's browser origin policy and provide the mount's `sessions` as the policy; they hold the one session provider, the declared roles, the bundled-client origins and that browser origin policy:

```ts
import { Effect, Layer } from "effect";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { AppAuth } from "#server/AppAuth.ts";

export const authentication = Effect.gen(function* () {
	const mounted = yield* betterAuthMount(AppAuth, { origin: { allow: ["http://localhost:3000"], missing: "allow" } });
	return { routes: mounted.routes, sessions: Layer.succeed(SessionPolicy, mounted.sessions) };
});
```

The mount's `origin` is the one place an application lists its browser origins. It takes the options of `trustedOrigins`, `{ allow, missing, sameOrigin? }`, builds the policy it gives to `sessions.origin`, and adds the same `allow` list to Better Auth's CSRF and callback checks, so the declaration's options refuse `trustedOrigins` at compile time. Without `origin`, the mount uses the options most applications want: with `PUBLIC_URL` configured, `{ allow: [publicOrigin], missing: "allow" }`; without it, in development and tests, `{ allow: [], missing: "allow", sameOrigin: true }`, which admits the host's own loopback authority.

Another provider implements `SessionProvider` from `server/session.ts`: a `get(headers)` Effect that answers an optional session whose `user` carries at least an `id`, and fails only with `AuthUnavailable`.

`allow` is an exact allowlist and `missing` is `"reject"` or `"allow"`. The mount takes options rather than a policy function because Better Auth must hear the same list; `trustedOrigins({ allow, missing })` builds that policy for a `SessionPolicy` an application assembles without the mount, and a custom `OriginPolicy` there can decide from the RPC name or transport headers. A denied policy fails with `Forbidden` before provider lookup and logs a warning that names the refused origin and the RPC, so an origin missing from the allowlist shows in the server's logs. On `appHost`, that same `allow` list admits sibling browser origins through the HTTP RPC guard and credentialed CORS on RPC and mounted auth routes. Responses reflect the exact Origin with `Access-Control-Allow-Credentials: true`; undeclared origins get no credentialed CORS. Wildcards and patterns are not expanded. A custom policy without a `trustedOrigins` list does not enable credentialed CORS.

To also accept the transport guard's same-origin requests, pass `sameOrigin: true`. This admits direct loopback HTTP and the forwarded HTTP or HTTPS authority only from a peer that the host's `HostClientAddress` trusts, which `appHost` provides from `TRUSTED_PROXY`; outside `appHost` nothing is trusted, so only direct loopback HTTP is admitted. Session resolution supplies that peer from the HTTP request, including the WebSocket upgrade; RPC message headers cannot supply it. Missing Origins still follow `missing`. Leave `sameOrigin` absent when an explicit public-origin allowlist should be the only authority.

For a separate frontend, declare its origin in the mount's browser origin policy, then pass the mount's sessions to `appHost`:

```ts
const mounted = yield* betterAuthMount(AppAuth, {
	origin: { allow: ["https://app.example.com", "https://www.example.com"], missing: "allow", sameOrigin: true },
});
const host = appHost({ group, handlers, routes: mounted.routes, sessions: Layer.succeed(SessionPolicy, mounted.sessions) });
```

Identity owns the browser origin declaration; there is no separate host CORS allow-list and no Better Auth `trustedOrigins` option. The mount adds the policy's `allow` list to Better Auth's trusted origins, beside the host's own origin (the configured public origin, or in development both loopback names on any port) and the declaration's `nativeOrigins`, so the provider's CSRF and callback checks accept the same sibling origins and refuse others with `INVALID_ORIGIN`. Browser fetch calls must set `credentials: "include"`. Origins the auth declaration names in `nativeOrigins` continue to use bearer sessions with cookies removed and credentials off, even if the browser policy lists them too.

CORS does not change cookie attributes. HTTPS sibling subdomains on the same registrable domain are usually same-site and can keep the existing SameSite setting. A frontend on another registrable domain is cross-site: the app must configure Better Auth's `advanced.defaultCookieAttributes` with `{ sameSite: "none", secure: true }` and serve the API over HTTPS for its cookie to accompany cross-site requests. Browser third-party-cookie restrictions still apply.

The mount's provider reads Better Auth's session with the cookie cache bypassed. No session becomes a missing session, and identity also rejects a session at or after its `session.expiresAt`, using Effect’s current clock. A failed lookup is logged in redacted form and fails with the generic `AuthUnavailable` message. It remains a failure even on an RPC with optional authentication.

### Local owners and machine callers

`localOwner` supplies a single configured person for a loopback application. Apply `machineTokenMigration` from `@shivaedev/identity/server/machineTokenMigration.ts` through the application's numbered PostgreSQL migrations, then create the provider with the application's `SqlClient` and Effect's `SecureRandom` and `Digest` services from `effect/crypto`:

```ts
import { Layer, Redacted } from "effect";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { localOwner } from "@shivaedev/identity/server/localOwner.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

const Manage = permission("app.manage");
const Read = permission("app.read");
const roles = roleSet(role("owner", [Read, Manage]), role("reader", [Read]));
const local = yield* localOwner({
  owner: { id: "owner", name: "Owner", email: "owner@example.test", role: "owner" },
  roles,
});
const sessions = Layer.succeed(SessionPolicy, local.sessions);
const bearerToken = Redacted.value(local.token);
const machine = yield* local.machines.issue({ name: "reader agent", scope: "reader" });
```

Pass `sessions` to `appHost` and hand `bearerToken` directly from the launching process to its own client. Use the session host with contracts declaring `Authenticated`, `AuthenticatedUser` or permission middleware. Pass it to `makeClient` as `bearerToken: Effect.succeed(bearerToken)`, which sends it as the WebSocket's first authentication frame. Native HTTP callers send `Authorization: Bearer <token>`. Credentials are required even on loopback; the policy also requires a loopback Host and peer and the existing same-origin check. A bundled native shell that talks to the local owner names its origins in `localOwner({ nativeOrigins })`; see [Bundled native clients](#bundled-native-clients). Authenticated handlers, query read policies and audit code receive the configured owner's id.

The owner credential lasts for this provider instance. Machine credentials persist in PostgreSQL as SHA-256 digests, and `issue` returns a redacted credential once. A machine acts on behalf of the owner, with `SessionUser.role` and `permissions` resolved solely from its scope through the application's `roleSet`. Use permission middleware for owner-only commands; an owner id alone does not distinguish machine rights. An undeclared scope cannot be issued. `machineTokens` from `server/machineTokens.ts` also exposes this store independently, taking `{ owner, roles }` and returning `issue`, `resolve` and `revoke`; resolved machine sessions include `{ machine: { id, name, scope }, user }`.

Call `local.machines.revoke(machine.id)` from authorized application code. Every machine lookup reads PostgreSQL, so the next request is refused after revocation. Existing live-query revalidation checks the same provider and closes a revoked bearer connection. `streamRevalidationInterval` configures that interval on `localOwner`, with the usual 30-second default. The token store does not authorize its administrative methods; applications decide who may issue and revoke credentials.

### Declare the application's auth once

An application states its Better Auth options, its roles and its default role in one declaration, and every piece that needs auth reads it: the mount, the demo seed, the admin step, the user directory, role assignment, the account role seed and the story kit's signed-in users. A story that mints a user therefore runs the same options as production.

```ts
// src/server/AppAuth.ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { AppAccess } from "#AppAccess.ts";
import { Member } from "#roles/Member.ts";

export const AppAuth = defineAuth({
	defaultRole: Member.name,
	options: { emailAndPassword: { enabled: true }, session: { cookieCache: { enabled: false } } },
	roles: AppAccess,
});
```

`defineAuth` refuses at compile time a `defaultRole` that `roles` does not declare. The options hold no `database`, `secret` or `baseURL`: the mount opens Better Auth on the application's SQL client and reads `BETTER_AUTH_SECRET` and `publicOrigin` from `@shivaedev/environment/publicOrigin.ts` itself. An application without stored roles declares `defineAuth({ options })`. An application with a bundled native client also names its origins here, in `nativeOrigins` (see [Bundled native clients](#bundled-native-clients)). The declaration is plain data; a story that needs another option spreads it, as in `{ ...AppAuth, options: { ...AppAuth.options, socialProviders } }`.

### Mount Better Auth

`betterAuthMount(AppAuth, host?)` returns the Better Auth instance and a native route Layer for `/api/auth/*`. Its second argument holds only what the host adds: `origin`, `emails`, `databaseHooks`, `onPasswordReset`, `roleSeed`, `signIn`, `preset` and `accountPreferences`. Its scoped acquisition waits for the auth context and the provider’s schema check before returning; a provider initialization or schema-check failure logs the redacted cause and fails with `AuthUnavailable`. Building a Layer from this acquisition therefore completes only when authentication is ready. Merge `routes` into the HTTP host and provide `sessions` as the application's `SessionPolicy`.

```ts
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { AppAuth } from "#server/AppAuth.ts";

const authentication = betterAuthMount(AppAuth);
```

The mount builds Better Auth's database with `betterAuthDatabase()` from `@shivaedev/identity/server/better-auth/adapters/database.ts`, which reads the application’s `SqlClient` and reserves connections from its PostgreSQL pool, so run the mount inside `appHost`’s `application` Effect, or provide sql’s `postgresLayer` for a standalone process. A `database` in the declaration's options replaces it; identity's own stories use that for a pool they observe or for Better Auth's memory adapter. Set `maxConnections` and `applicationName` on the application SQL Layer. The mount does not run migrations or require identity's migration history. Use frozen numbered auth migrations as described below, or keep an existing migrator during the transition described in [Auth tables owned by another migrator](#auth-tables-owned-by-another-migrator). The application SQL Layer owns shutdown.

`betterAuthMount` enables Better Auth's native database joins by default. Session lookups through the Effect provider and mounted HTTP routes cancel their PostgreSQL queries quietly when interrupted, including when the user table is locked. This avoids Better Auth's fallback join error output and account ids in the console. An explicit `advanced.database.joins` option overrides the default.

The adapter captures the SQL transaction at creation. A mount created at startup does not join a later `transact` around an `auth.api` call: its auth writes commit independently and survive the application's rollback. For a shared boundary, create the mount inside `transact`, and use it only within that transaction:

`auth.api` answers with Promises, so the call goes through a module in `adapters/` that returns an Effect:

```ts
// src/server/adapters/signUpEmail.ts
import { Effect } from "effect";

interface EmailAccount {
	readonly email: string;
	readonly name: string;
	readonly password: string;
}

export const signUpEmail = <TCreated>(
	auth: { readonly api: { readonly signUpEmail: (request: { readonly body: EmailAccount }) => Promise<TCreated> } },
	body: EmailAccount,
) => Effect.tryPromise(() => auth.api.signUpEmail({ body }));
```

```ts
import { SqlClient } from "effect/sql";
import { transact } from "@shivaedev/sql/transact.ts";
import { signUpEmail } from "#server/adapters/signUpEmail.ts";

const register = (body: { email: string; name: string; password: string }) =>
	Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const { auth } = yield* betterAuthMount(AppAuth);
		const created = yield* signUpEmail(auth, body);
		yield* sql`insert into registrations (email) values (${created.user.email})`;
		return created.user;
	}).pipe(transact(), Effect.scoped);
```

With `SqlClient`, `Reactivity` and `Store` provided, the auth and application rows commit or roll back together. The mount's `before` and `after` hook SQL shares that outer boundary too.

Provide `memoryStore` once around the host Layer with `Layer.provide(memoryStore)`, so auth mounts and other rate-limited operations share it. For a standalone authentication Effect, use `authentication.pipe(Effect.provide(memoryStore))`.

Run this Effect in the host's scope; the application SQL Layer manages its connections. A rejected auth handler returns HTTP 503 with `Authentication is temporarily unavailable`.

The mount reads the secret only from `Config.Redacted("BETTER_AUTH_SECRET")`, and the declaration's options refuse `secret` and `trustedOrigins` at compile time; a story supplies the secret through the `ConfigProvider` it gives the mount, and trusted origins come from the mount's `origin` policy. A function generic over the declaration's options constrains them to `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`, as in `appAuth<const TOptions extends Omit<BetterAuthOptions, "secret" | "trustedOrigins">>(options: TOptions)`, because a wide `BetterAuthOptions` may carry either and does not compile. `defineAuth` returns the options as declared, with neither key, so `{ ...AppAuth.options, basePath: "/auth" }` mounts with the spread options' types. The configured public origin supplies the default base URL, trusted origin and HTTPS secure-cookie setting. `publicOrigin` requires `PUBLIC_URL` in a deployment, so the mount, and `provisionAdmin` with it, fails at startup with a configuration error naming `PUBLIC_URL` when a deployment leaves it unset. In a development or test process without `PUBLIC_URL`, `baseURL.allowedHosts` defaults to `["127.0.0.1:*", "localhost:*"]` over HTTP and Better Auth trusts `http://127.0.0.1:*` and `http://localhost:*`, accepting both loopback names on any port through a development proxy. An explicit `baseURL` (including `baseURL.allowedHosts`) replaces its default; the trusted origins always add the `origin` policy's list to the host's own.

`AUTH_RATE_LIMIT_ENABLED` is a Config boolean that defaults to true and takes precedence over `options.rateLimit.enabled`. Buckets belong to the host-provided `Store` from `@shivaedev/rate-limit/Store.ts`. Better Auth chooses the rules and client-IP keys; the mount prefixes keys with `identity:auth:` and always uses that Store, overriding Better Auth's `storage` and `customStorage` options. Memory budgets are shared by mounts using the same store and reset when a new host builds a fresh memory store. PostgreSQL budgets are shared across hosts using the same database; include `postgresMigration` from `@shivaedev/rate-limit/postgresMigration.ts` in the application's numbered migrations and provide `postgresStore` from `@shivaedev/rate-limit/adapters/postgresStore.ts`. Both stores start each window at the first admitted request; refused attempts leave the window unchanged. A refusal returns HTTP 429 with the remaining time rounded up to whole seconds in `X-Retry-After`; a store failure returns HTTP 503.

The mount also requires the current account password on `/change-email`. Use `changeEmail` from `@shivaedev/identity/client/changeEmail.ts` with the application's Better Auth client. The browser-safe adapter returns an input-to-Effect function whose `ChangeEmailInput` requires `newEmail` and `password` and accepts an optional `callbackURL`. It maps refusals through `authCall` to typed auth failures, including `INVALID_PASSWORD`.

```ts
import { changeEmail } from "@shivaedev/identity/client/changeEmail.ts";

const submitEmailChange = changeEmail(authClient);
yield* submitEmailChange({ newEmail, password: currentPassword });
```

Missing, empty, non-string, overlong and incorrect passwords are refused with HTTP 400 and `INVALID_PASSWORD`; accounts without a credential password are also refused. The check uses Better Auth's configured password verifier and applies to cookie and signed bearer sessions before an email can change or a verification email can be sent. Better Auth still owns email verification and the rest of the email-change flow.

Password resets revoke existing sessions by default. Set `emailAndPassword.revokeSessionsOnPasswordReset: false` in the Better Auth options to retain them explicitly. These defaults sit alongside the mount's rate limiting; application plugins and the provider's email-change settings remain in effect.

The mount resolves the client address from the host's one `HostClientAddress` from [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#serving-a-fetch-api-handler), which `appHost` provides from `TRUSTED_PROXY` and `AUTH_CLIENT_IP_HEADER`; the mount reads no proxy settings of its own. An untrusted transport peer loses `forwarded`, `x-forwarded-for`, `x-real-ip` and the configured client-IP header before Better Auth sees the request. `AUTH_CLIENT_IP_HEADER` defaults to `x-forwarded-for`. Without a trusted proxy, auth rate limiting uses the connection peer address, so different peers have separate buckets and Better Auth receives a client IP without a missing-IP warning. A trusted peer's configured forwarded header takes precedence over the peer address. A mount served outside `appHost` provides `HostClientAddress` itself; without it nothing is trusted and every request uses its peer address.

On Railway, set `AUTH_CLIENT_IP_HEADER=x-real-ip` and `TRUSTED_PROXY=100.64.0.0/10`; `@shivaedev/deploy`'s `webService` sets both. Session addresses and auth rate limiting then use Railway's edge-written `X-Real-IP` and ignore client-sent `X-Forwarded-For`. Proxy trust still applies: an untrusted peer or a trusted peer without `X-Real-IP` uses its connection address.

The auth HTTP server span records the rate-limit address resolved from the host's `HostClientAddress` in `auth.rate_limit.address` and its source in `auth.rate_limit.address_source`: `forwarded` for the trusted proxy's configured header, or `peer` for the connection address. These attributes accompany counted sign-in attempts and HTTP 429 refusals, so operators can inspect the choice directly. The recorded address follows Better Auth's normalization, including IPv6 subnet grouping; a trusted peer without a forwarded header records `peer`.

For email sign-in through `appHost`, the session record's `ipAddress` follows the same rule. With a trusted peer, `AUTH_CLIENT_IP_HEADER=x-real-ip` stores `X-Real-IP` even if `X-Forwarded-For` supplies a different address; the default header selects the rightmost untrusted address in the `X-Forwarded-For` chain, ignoring trusted proxy hops on the right. With an untrusted peer, neither header can supply the stored address. Sign-in attempts from an untrusted peer share one bucket per path; with a trusted peer and `x-real-ip`, changing `X-Forwarded-For` does not change the bucket, while changing `X-Real-IP` does.

The mount serves Better Auth through `fetchRoute` from [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#serving-a-fetch-api-handler), so auth request bodies are bounded by the server's `HttpIncomingMessage.MaxBodySize`, which `appHost` provides from `maxBodySize` or `MAX_BODY_SIZE`. A larger body is answered 413 before Better Auth runs. A mount served outside `appHost` provides `MaxBodySize` itself: without it every auth request that carries a body is refused 413, as `readBoundedBody` refuses it, while GET and HEAD requests still reach Better Auth.

#### Application database hooks

Pass Effect hooks in the mount's second argument under `databaseHooks`. The shape, arguments and successful results match Better Auth's database hooks; each callback returns an Effect instead of a Promise. `BetterAuthDatabaseHooks` and the structural `BetterAuthHookError` type live in `@shivaedev/identity/server/better-auth/databaseHooks.ts`.

```ts
import { Context, Effect } from "effect";
import type { BetterAuthHookError } from "@shivaedev/identity/server/better-auth/databaseHooks.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";

class SessionAdmission extends Context.Service<
	SessionAdmission,
	{
		readonly check: (userId: string) => Effect.Effect<void, BetterAuthHookError>;
	}
>()("app/SessionAdmission") {}

const authentication = betterAuthMount(AppAuth, {
	databaseHooks: {
		session: {
			create: {
				before: (session) => Effect.flatMap(SessionAdmission, ({ check }) => check(session.userId)),
			},
		},
	},
});
```

Provide the hook's services when building the mount. Mounted HTTP requests run hooks with the request's services, spans, log annotations and cancellation signal; request services override the mount's services. A direct call through `auth.api` uses the mount's services and the endpoint request's signal when present.

Fail a `before` hook with `{ code: "MEMBERS_ONLY", message: "Membership is required" }`, or an application tagged error with those fields, to refuse the operation with HTTP 403 and that code and message. Defects remain defects in the mounted request, even when Better Auth catches the callback rejection. Hooks follow Better Auth's lifecycle: use `before` to refuse a write; `after` runs after the write and does not undo it.

Effect hook SQL uses the hook runtime's Effect context; it does not inherit Better Auth's internal write transaction. In a startup mount, a `before` hook's application SQL can commit even when that hook refuses the operation and Better Auth rolls back its auth rows. Use the transaction-local adapter and mount composition above when those writes must roll back together. Completing an `after` hook does not mean the outer application transaction has committed.

The mount announces identity's change keys after Better Auth writes a user or a session, so live readers of `userKeys` and `sessionKeys` refresh after a sign-up, a profile change, a sign-in or a sign-out; the application writes nothing for it. A mount created inside `transact` binds the announcement to that transaction's commit, and a rollback announces nothing. A startup mount announces in a transaction of its own after Better Auth's write commits, so a reader can briefly see the new row before its screen refreshes. The announcement needs the application's `SqlClient` and `Reactivity` in the mount's context, as `appHost`'s `application` Effect provides.

Native callbacks in the declaration's options run before the corresponding Effect callbacks. A native `before` returning `false` stops the Effect callback too. Data changes compose in order. Identity's sign-in policy still runs after the application's session hook.

#### Application password-reset hook

Pass `onPasswordReset` in the mount's second argument to run an Effect after a password reset. Its `{ user }` argument follows Better Auth's callback; `BetterAuthPasswordReset` lives in `@shivaedev/identity/server/better-auth/PasswordReset.ts`. The callback reads the mounted request's services, or the mount's services for direct `auth.api` calls, so an application can invoke its grant-revocation service without capturing a runtime or the returned auth instance.

```ts
const authentication = betterAuthMount(AppAuth, {
	onPasswordReset: ({ user }) => Effect.flatMap(SessionAdmission, ({ check }) => check(user.id)),
});
```

The native `emailAndPassword.onPasswordReset` callback runs first. An Effect failure with `BetterAuthHookError` fields reaches the caller as HTTP 403 with its code and message. This callback follows Better Auth's post-reset lifecycle; a failure does not undo the password change.

### Seed local demo users

`defineSeed(AppAuth, { users, run })` builds the PostgreSQL and Better Auth layers from `DATABASE_URL`, finds or creates each persona by email, assigns its role through `assignRole`, then evaluates `run` with that user's `Identity`, `SessionUser` and query viewer. Its SQL client carries the application client's default snake_case to camelCase name transforms from `clientOptions`, so the application's repositories and services read their rows inside `run` as they do in the host. The database must already be migrated. Only PostgreSQL URLs on `localhost`, `127.0.0.1` or `[::1]` are accepted; connection host overrides are refused before connecting.

```ts
import { Effect, Redacted } from "effect";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { defineSeed } from "@shivaedev/identity/server/better-auth/defineSeed.ts";
import { AppAuth } from "#server/AppAuth.ts";

const seed = defineSeed(AppAuth, {
	users: [{ email: "alice@demo.test", name: "alice", password: Redacted.make("local-demo-password"), role: "member" }],
	run: Effect.gen(function* () {
		const user = yield* SessionUser;
		yield* Effect.logInfo(`Seed application data for ${user.email}`);
	}),
});
```

The seed mounts Better Auth with the declaration's options, so custom user tables and authentication options apply. Existing emails reuse the same user ID, profile and password; each seed run assigns the declared role and runs the application Effect again, so application data seeding should itself be repeatable. New users receive password credentials and can sign in with the declared password.

### Create the first administrator

`provisionAdmin(AppAuth, Owner.name)` from `@shivaedev/identity/server/better-auth/provisionAdmin.ts` is the whole create-admin command. It reads `ADMIN_EMAIL`, `ADMIN_NAME` (default `Administrator`), `ADMIN_PASSWORD` and `DATABASE_URL`, and opens the mount, which reads `BETTER_AUTH_SECRET` and the public origin, finds or creates that user through `UserProvisioning` and assigns the role through `assignRole`, and returns the user. Running it again for the same address finds the existing user, keeps its password and assigns the role again instead of failing. It accepts any PostgreSQL URL, unlike the seed, and marks the address of a user it creates verified. Because it skips Better Auth's sign-up endpoint, it applies that endpoint's password limits itself: an `ADMIN_PASSWORD` shorter than the declaration's `emailAndPassword.minPasswordLength` (default 8) or longer than its `maxPasswordLength` (default 128), an empty or unset one included, fails with `AdminPasswordLength` naming the limits, before anything is stored. An existing account whose address is not verified, such as one someone else signed up with that address, fails with `UnverifiedAdminEmail` and keeps its role; an existing verified account receives the role.

```ts
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { provisionAdmin } from "@shivaedev/identity/server/better-auth/provisionAdmin.ts";
import { Owner } from "#roles/Owner.ts";
import { AppAuth } from "#server/AppAuth.ts";

NodeRuntime.runMain(provisionAdmin(AppAuth, Owner.name));
```

For other provisioning, provide `betterAuthUserProvisioning(auth)` from `@shivaedev/identity/server/better-auth/adapters/userProvisioning.ts` and call `(yield* UserProvisioning).findOrCreateUser({ email, name, password })`, importing `UserProvisioning` from `@shivaedev/identity/server/UserProvisioning.ts`.

### User directory

Applications use the `UserDirectory` port from `@shivaedev/identity/server/UserDirectory.ts` instead of reading auth tables. Provide `betterAuthUserDirectory(AppAuth)` from `@shivaedev/identity/server/better-auth/userDirectory.ts` with the application's SQL Layer. Setting the declaration's `options.user.modelName` to `"users"` directs directory reads to that table, including the admin Users view and its pagination. The adapter follows Better Auth's configured user model, name, email, creation and modification columns, and additional-field or plugin role mapping. It shares an existing Reactivity service when supplied and creates one otherwise.

```ts
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";

const directory = yield* UserDirectory;
const page = yield* directory.list({ limit: 25 });
const role = yield* directory.role(userId);
const changed = yield* directory.assignRole(userId, "member");
yield* directory.deleteUser(userId);
const names = yield* directory.names([userId]);
```

`list` takes `UserListInput` (a limit of 1–100 and an optional exclusive user-id cursor) and returns `UserList`: users ordered by id with id, name, email, declared role and UTC creation time, plus an optional next cursor. When the Better Auth options include the `username` plugin, a user who has a username also carries `username`, in the spelling they chose (`displayUsername`, falling back to the stored `username`); without the plugin no user has the key. `role`, `assignRole` and `deleteUser` fail with `NotFound` for a missing user. `deleteUser` needs the `AccountDeletion` service that `accountDeletion(AppAuth)` provides: under the same transaction lock as `assignRole`, it refuses to delete the final holder of `AssignRoles` with `LastRoleAssigner`, then erases the person exactly as their own account deletion does, hand-over included, without asking for a password. `names` returns existing `{ id, name }` accounts ordered by id, omitting unknown ids and duplicates; an empty request returns no accounts. Storage and decoding failures return `AuthUnavailable`, including an undeclared role requested through the port.

The port is for trusted server code; applications authorize callers before using it. Assignments share the transactional last-assigner guard below. Identity exports `userKeys` and `roleKeys` collections from `@shivaedev/identity/users.ts`. Successful role changes announce both user and role item keys after commit, also refreshing their list readers. Another `UserDirectory` implementation must announce its changes the same way, as the Better Auth directory does with `userKeys.item`, because a users list, such as the admin Users page, reruns only when a change is announced: the Users page's role change declares no keys of its own. Contract queries can declare `reads: () => [userKeys.list]` or `reads: ({ userId }) => [roleKeys.item(userId)]`.

### Role assignments

A declaration with `roles` and `defaultRole` stores each user's role. Identity adds `/admin/set-role`, `/admin/update-user` and `/admin/create-user` to the disabled HTTP paths and sets the Better Auth admin plugin's `adminRoles` to `[]`. Existing disabled paths remain in effect. The admin Users page remains the application path for role changes.

Seeds and trusted operator commands use the same transactional write and last-role-assigner guard as the Users page:

```ts
import { assignRole } from "@shivaedev/identity/server/better-auth/assignRole.ts";

yield* assignRole(AppAuth, userId, "owner");
```

Supply the application's `SqlClient` Layer. `assignRole` uses the existing Reactivity service when present and supplies its own when absent, so server-only apps need no Users page or Reactivity Layer. This trusted server verb has no caller authorization check; authorize operator access before calling it. It returns whether the role changed, fails with `NotFound` for a missing user, and refuses to remove the final holder of `AssignRoles` (`roles.assign`) with `LastRoleAssigner`. Both declarations live in `@shivaedev/identity/roles.ts`. Writes serialize through the same PostgreSQL transaction lock and publish identity’s user and role change keys after commit. The Users page adds its caller permission check and audit log.

`assignRole` reads the table mapping from the declaration's options. Role administration uses `user.modelName`, `user.fields.updatedAt` and `user.additionalFields.role.fieldName`. Role-aware migrations and schema checks preserve the role field mapping. Trusted code that holds only a role set may pass `{ roles }`, which keeps Better Auth's default table and column names.

For named provider accounts, pass a configured `accountRoleSeed` to the mount:

```ts
import { Config } from "effect";
import { accountRoleSeed } from "@shivaedev/identity/server/better-auth/adapters/accountRoleSeed.ts";
import { ProviderAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { Operator } from "#roles/Operator.ts";
import { AppAuth } from "#server/AppAuth.ts";

const operators = Config.schema(ProviderAccounts, "AUTH_OPERATOR_ACCOUNTS").pipe(Config.withDefault([]));

const mounted = yield* betterAuthMount(AppAuth, { roleSeed: accountRoleSeed(AppAuth, Operator.name, operators) });
```

Set `AUTH_OPERATOR_ACCOUNTS=github:1001,github:1002` using stable provider account IDs. `ProviderAccounts` shares the parser and account-ID validation of `AllowedAccounts`, while accepting an empty list. `Config.withDefault([])` also accepts an unset variable. Both grant nothing. Invalid entries fail boot with `ConfigError`.

The mount runs the seed at boot for existing users and before creating sign-in sessions, including the first provider sign-in. A listed account that has never signed in is ignored until it does. Assignments go through `assignRole`, including its last-role-assigner guard and commit invalidation. The seed uses the application's SQL Layer and follows the declaration's user mapping above and `account.modelName` plus `account.fields.accountId`, `providerId` and `userId` at boot and sign-in.

The seed only grants: removing an account from config does not restore its previous role. To demote it, first remove the account from config and restart the server, then assign the desired role through the Users page or a trusted `assignRole` command. Keep another holder of `AssignRoles` before demoting the last administrator. A still-listed account receives the configured role again on sign-in or boot.

### Administer signed-in sessions

`Sessions` from `@shivaedev/identity/Sessions.ts` is a defined module, which is server code: register it as `module: Sessions`, or serve it through admin's sessions page with `serveAdminPage(SessionsPage, Sessions)`. Install `permissionLayer(SessionsPermission)` using `SessionsPermission` from `@shivaedev/identity/sessionPermissions.ts` and the mounted session policy. Supply the application's Effect `SqlClient`; the operations use the default Better Auth PostgreSQL user and session tables. Browser code imports the client contract under the same name from `@shivaedev/identity/generated/Sessions.ts`, and the `SignedInSession`, `SessionCursor` and `SessionListInput` schemas and the `SessionList` type from `@shivaedev/identity/signedInSessions.ts`.

Grant `ManageSessions` (`sessions.manage`) from `sessionPermissions.ts` to the roles that manage sessions. The starter grants it to admin and owner. Both operations use the same permission middleware and `Forbidden` refusal as the admin Users page. They require no Better Auth admin plugin.

`identity.sessions.list({ limit, cursor? })` returns `{ sessions, next }`, where `next` is an `Option` containing the next cursor. Limits are 1–100. Pass the returned cursor unchanged to read the next page; removing an earlier session does not shift later pages. Only unexpired sessions appear, ordered by last activity descending, then session id descending. Each session has `id`, `user: { id, name, email }`, and native Effect UTC `startedAt`, `lastActivityAt` and `expiresAt` values. Last activity is the provider's stored session `updatedAt`, so its precision follows the application's Better Auth session-refresh policy. Pages read current storage rather than a frozen snapshot.

`identity.sessions.revoke({ id })` deletes just that session and returns `NotFound` when the id is unknown. Its next protected request is unauthorized, and its open live subscriptions end at the configured session revalidation interval. Other sessions for the same user continue working. This uses database-backed sessions and the same storage-removal and revalidation path as `revokeUnadmitted`; secondary session storage is outside this SQL administration path.

### Bundled native clients

For a Capacitor or similar WebView whose page is served from the app bundle, name the bundle's exact origins once, in the auth declaration's `nativeOrigins`. List only bundled-client origins here, never browser origins. Every check reads that one list:

- the mount installs Better Auth's own `bearer({ requireSignature: true })` plugin from the existing dependency and adds the origins to Better Auth's trusted origins beside the browser origin policy's; do not add a second bearer plugin;
- only a sign-in answer to a request from one of these origins carries the signed credential in `set-auth-token`;
- the mount's `sessions` carries the list into `SessionPolicy`, whose session origin check admits it beside the `origin` policy;
- `appHost` reads the list from `SessionPolicy` to admit those origins through the RPC transport guard, the RPC socket upgrade and the browser error and trace routes, and to answer their CORS;
- the mounted auth route reads it from `SessionPolicy` and holds every request that comes from one of these origins, or carries a cookie or an `Authorization` header other than Basic, to the host's own origin rules: over loopback or the host's trusted proxy, which it reads from `HostClientAddress` in `@shivaedev/http/server/HostClientAddress.ts`, and from no foreign origin. It refuses any other such request with 403.

Declaring native origins changes nothing for clients that act without a session. An OAuth client registers and exchanges its codes from any origin, a login provider posts its answer to the callback, and Better Auth's own checks decide about both, as they do without `nativeOrigins`. A request that shows an access token as a bearer, such as one to `/oauth2/userinfo`, has to come from a server or the host's own origin.

Wildcards, patterns, `null` and URLs with paths fail the mount at startup with a config error. Without `nativeOrigins` the mount stays cookie-only and the host admits no bundled origin.

```ts
import { Layer } from "effect";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

export const AppAuth = defineAuth({ nativeOrigins: ["capacitor://localhost", "https://localhost"], options: {} });
const mounted = yield* betterAuthMount(AppAuth);
const host = appHost({ group, handlers, routes: mounted.routes, sessions: Layer.succeed(SessionPolicy, mounted.sessions) });
```

Provide `mounted.sessions` as the policy, spreading it under any field you add, such as your own provider: `nativeOrigins` and the browser origins reach the session origin check and the host only through it, and a policy without it admits no bundled origin.

The list goes where the session policy is made:

| Host                       | Where the list goes                                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Better Auth                | `defineAuth({ nativeOrigins, options })`, then provide `mounted.sessions` as `SessionPolicy`                                                        |
| Local owner                | `localOwner({ nativeOrigins, owner, roles })`, then use its `sessions` as the policy                                                                |
| Hand-built `SessionPolicy` | `nativeOrigins: yield* Schema.decodeUnknownEffect(NativeOrigins)(origins)`, with `NativeOrigins` from `@shivaedev/identity/server/NativeOrigins.ts` |

`localOwner` refuses the same malformed origins at start with a config error, and `NativeOrigins` is a branded type, so a hand-built policy holds only a decoded list.

Always take the provider from the mount's `sessions`, even without a sign-in policy: it applies the mount's credential selection to the same request-local identity, profile and role middleware used by cookies. A same-origin request or a request without an Origin carrying the session cookie uses only that cookie, even if invalid or revoked; its bearer header cannot switch accounts or rescue it. Otherwise the signed bearer is resolved by Better Auth. Missing, unsigned, tampered, expired and revoked bearer sessions produce `Unauthorized` at protected RPCs.

A native client keeps its signed credential behind identity's credential port and hands its storage to one Layer. `SessionCredential` from `@shivaedev/identity/client/SessionCredential.ts` is shaped like `SessionMemory`: `read`, `write` and `clear` Effects that fail with `SessionCredentialUnavailable`. In a phone app, [`startNative`](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone) makes that Layer over the iOS Keychain and Android's Keystore and hands it to the application. Any other shell writes its own over the system's secure storage, in its `adapters/`; never use localStorage, sessionStorage or IndexedDB.

Pass that Layer to the Better Auth client as a plugin, and to [`nameHost`](https://github.com/ShivaeDev/platform/tree/main/packages/react#name-the-host-of-a-native-shell) through `storedCredential`, so the contract clients, error reports and traces reach the same host. `startNative` names the host itself; another shell calls `nameHost` before the first render. When the mount captures [account preferences](#account-preferences-and-logical-days), install the same `preferencesPlugin()` the browser uses on the native auth client too, so the device's timezone and locale are captured at sign-in:

```ts
import { createAuthClient } from "better-auth/client";
import { Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { nameHost } from "@shivaedev/contract/namedHost.ts";
import { sessionCredentialPlugin } from "@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts";
import { preferencesPlugin } from "@shivaedev/identity/client/preferencesPlugin.ts";
import { storedCredential } from "@shivaedev/identity/client/SessionCredential.ts";

export const authClient = createAuthClient({
	baseURL: "https://notes.example.com",
	plugins: [sessionCredentialPlugin(shellCredential), preferencesPlugin()],
});
nameHost({ origin: "https://notes.example.com", bearerToken: Effect.provide(storedCredential, shellCredential) });
const client = makeClient(contracts, { registry });
```

The plugin sends every auth request with `credentials: "omit"` and the stored credential as `Authorization: Bearer <credential>`, stores the `set-auth-token` header of a sign-in answer, and clears the credential when sign-out succeeds or a `get-session` check answers signed out. An answer changes the stored credential only when its request carried the credential stored at the moment it answers, so a session check sent before sign-in that answers signed out after it leaves the new credential in place. A check that carried no credential clears nothing, so a login stays stored when a locked phone could not read it. The application never reads or writes the token itself. Browser responses keep HttpOnly cookies and omit the plugin's token header and JSON token fields. Clients without a bundled Origin receive cookie responses.

Native sign-out revokes the stored session. Signing in again while sending the current bearer replaces it and revokes the old session after successful sign-in. Streams keep their original request headers, so the old session ends with `Unauthorized` on the next revalidation; it never adopts the replacement. Keep cookie caching disabled for database-backed revocation and choose `streamRevalidationInterval` for the required delivery window.

Use `nativeOrigins` for bundled clients so their transport remains credential-free; other declared origins follow the sibling browser policy above.

The host answers CORS the same way on every route it serves: a native or sibling browser origin's preflight allows `GET`, `HEAD`, `PUT`, `PATCH`, `POST` and `DELETE` and the headers the preflight asks for, such as the two account preference headers. Native responses echo the allowed origin exactly with `Vary: Origin` and expose `set-auth-token`. Native responses never enable CORS credentials. It strips cookies from native requests before the route runs, so only the signed bearer session can authenticate them. This prevents native access from opening a cookie CSRF path, even if a caller sends a cookie. Resource authorization remains app-owned.

A WebView's live queries subscribe over the shared WebSocket client. `storedCredential` reads the port each time the socket connects: contract's `makeClient` sends the credential stored then as the socket's first frame, as the [contract guide](https://github.com/ShivaeDev/platform/blob/main/packages/contract/README.md#build-a-shared-websocket-client) describes, and connects without one when none is stored. A new client after each sign-in, sign-out or second sign-in, as React's `SessionBoundary` makes one per session, therefore carries the current credential. The host refuses a query's change stream over HTTP with `WebSocketRequired`. Over HTTP, use the WebView's own fetch with `credentials: "omit"` for commands, one-off reads and explicit NDJSON streams, and abort a stream's request to release server work; a buffering native HTTP bridge cannot deliver a stream incrementally. The host still validates trusted proxy peers and forwarded authority, enforces NDJSON and body limits, uses only transport credentials, redacts diagnostics and authorizes sessions. Native HTTP callers without an Origin can exercise bearer RPC with an origin policy that explicitly permits missing Origins.

### Decide who may sign in

For applications that sign in only through an OAuth provider, select the provider-only preset:

```ts
const AppAuth = defineAuth({ defaultRole: Member.name, options: { socialProviders: { github } }, roles: AppAccess });
const mounted = yield* betterAuthMount(AppAuth, { preset: "provider-only" });
```

The preset disables email/password sign-in and sign-up, password reset and change requests, password verification, email change and verification, magic-link sign-in and verification, and every Better Auth admin HTTP endpoint. Closed endpoints answer HTTP 404 even when the admin or magic-link plugin is installed. It strips access, refresh and ID tokens from account creates and updates, disables account cookies and turns off the session cookie cache, including when the supplied Better Auth options enable it. It preserves application hooks and disabled paths. Existing stored credentials are not deleted at startup.

Without a preset, the mount keeps the application's existing sign-in configuration.

Give the mount a sign-in policy as its second argument, and provide `mounted.sessions` as the policy so a removal ends access on the next request:

```ts
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { Effect, Layer } from "effect";
import { allowedAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { AppAuth } from "#server/AppAuth.ts";

const authentication = Effect.gen(function* () {
	const mounted = yield* betterAuthMount(AppAuth, {
		origin: { allow: ["https://app.example"], missing: "reject" },
		preset: "provider-only",
		signIn: { accounts: allowedAccounts, recheckInterval: "5 minutes", rule: inOrganization },
	});
	yield* mounted.revokeUnadmitted;
	return { ...mounted, sessions: Layer.succeed(SessionPolicy, mounted.sessions) };
});
```

`github` is the application's GitHub client settings. `inOrganization` is the application's rule, `(account: ProviderAccountValue) => Effect<boolean, E, R>`, which asks the provider whether that account belongs to its organization; the mount requires the rule's `R`, and its failures stay typed. Both parts are optional, and a user is admitted when one of their provider accounts is on the list and the rule admits that account.

`allowedAccounts` reads `AUTH_ALLOWED_ACCOUNTS` through Effect Config and decodes it with the `AllowedAccounts` Schema: comma-separated `providerId:accountId` entries, such as `github:1001,github:1002` for two GitHub user IDs. GitHub account IDs must contain decimal digits only; a login such as `github:octocat` stops the mount with a `ConfigError` naming the entry and expected form. Providers without a known format accept any non-empty account ID. Whitespace around providers and IDs is trimmed. A malformed or empty list stops the mount with a `ConfigError`. For another variable name, pass `Config.schema(AllowedAccounts, "NAME")` as `accounts`.

At sign-in the mount installs the policy into Better Auth's own hooks. `user.validateUserInfo` checks the provider account from the provider's verified profile before Better Auth creates a user, so a refused sign-up leaves no user behind. Sign-ups without a provider account, such as email and password, are refused while a policy is set. `databaseHooks.session.create.before` checks the stored accounts of a returning user before Better Auth creates the session. A refused OAuth sign-in redirects to the error URL with `error=sign_in_refused`, and a refused API call answers HTTP 403 with code `sign_in_refused`. When the rule fails, the sign-in is refused with `sign_in_unavailable` and no user is created. The application's own `databaseHooks.session.create.before` runs before the policy's, and a session it refuses stays refused.

A removal takes effect on the user's next request through the mount's session provider: the list is read from Config at every check, the user is refused with `Unauthorized`, and Better Auth's internal adapter deletes every stored session of that user. With environment variables, the list changes when the application restarts with the new value; a Config provider whose values change at runtime applies a removal without a restart. The rule's answer for each provider account is reused for `recheckInterval`, five minutes by default, so a rule that turns false refuses the user on their first request after that interval. A failing rule, or a list that no longer decodes, answers `AuthUnavailable` and keeps the session.

`revokeUnadmitted` checks every stored user against the current policy, deletes the sessions of each user it no longer admits and succeeds with `{ users, sessions }`, the number of users and sessions it revoked. Run it at startup, as above, or from an administrative command. It fails with the rule's error or with a `ConfigError`.

`mounted.admitsUser(userId)` checks the same sign-in policy against the user's stored provider accounts, without caching rule verdicts or deleting browser sessions. Use it to admit an already authenticated user through another transport, such as MCP. It returns an Effect of boolean, fails with `AuthUnavailable` if admission cannot be checked, and admits all users when no sign-in policy is configured.

Without `signIn`, the mount installs no sign-in policy hooks and `revokeUnadmitted` revokes nothing. `mounted.sessions.provider` is an Effect `SessionProvider`, and `mounted.sessions` puts it beside the mount's roles and bundled-client origins. Its policy check runs in the request fiber, preserving request spans, log annotations and interruption. Supply the application's Config provider to the server Layer so request-time account checks read the same configuration as startup.

### Once per feature: identity and typed refusals

Use `Authenticated` when the operation needs `Identity`, and `MaybeAuthenticated` with `maybeAuthenticatedLayer()` when it reads `OptionalIdentity`:

```ts
import { Effect, Option, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { OptionalIdentity } from "@shivaedev/identity/identity.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";

export const Greetings = RpcGroup.make(Rpc.make("Greeting", { success: Schema.String })).middleware(MaybeAuthenticated);

export const GreetingHandlers = rpcHandlers(Greetings, {
	Greeting: () =>
		Effect.map(OptionalIdentity, (identity) =>
			Option.match(identity, {
				onNone: () => "hello anonymous",
				onSome: ({ id }) => `hello ${id}`,
			}),
		),
});
```

A missing session produces `Option.none()` here. The same policy still rejects forbidden origins and distinguishes provider failure from an anonymous caller. Signed-in authenticated requests annotate the user's id on logs as `userId` and spans as `user.id`.

For an HTTP RPC server that serves only the local machine, wrap its HTTP effect with `localRpcGuard` from `@shivaedev/identity/server/adapters/local.ts`. Provide the native `HttpServerRequest` and `RpcSerialization` services around the returned effect, using the same serialization as the RPC server. No session provider is required.

By default, the guard returns HTTP 403 before running the effect unless the transport reports a loopback peer address, the Host is a loopback host, any Origin matches the HTTP Host, and the content type matches the serialization. An absent peer address is rejected, and a DNS-rebinding Host on a loopback connection is refused. The optional second argument, `localRpcGuard(effect, trustedProxy)`, enables the same address and range forwarding policy as `appHost`.

The same module exports `loopbackOnly(effect)` for local page routes, reading `HttpServerRequest` from the Effect environment and `sameOrigin(request)` for an HTTP Origin check. `loopbackOnly` checks Host and any known peer address; it permits an absent peer address so embedded Fetch page handlers remain usable. It does not check Origin or content type.

`trustedProxyPeer(trustedProxy?)` compiles the guard's proxy address list into an `(address: string) => boolean` predicate. Use it with the transport's remote address when another route needs the same proxy trust decision. It supports the same IP addresses, CIDR ranges and IPv4-mapped IPv6 peers as `appHost`; absent or malformed configuration matches no peer. It does not read forwarded headers.

Client-address resolution behind a trusted proxy, `clientAddress` and `clientIpHeaderConfig`, lives in [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#serving-a-fetch-api-handler) beside `fetchRoute`, which Better Auth's routes and the application host share.

`trustedProxyRanges(trustedProxy?)` from `@shivaedev/identity/server/trustedProxyRanges.ts` returns the equivalent IP addresses and CIDR ranges used by that matcher. Mapped IPv6 addresses and CIDRs become IPv4 entries: `::ffff:127.0.0.0/104` becomes `127.0.0.0/8`, including hexadecimal mapped forms. Broader IPv6 ranges retain both native IPv6 and mapped IPv4 coverage. Missing or malformed configuration returns an empty list. Pass these ranges to a forwarded-header integration after checking the transport with `trustedProxyPeer`.

Declare expected refusals with the shared tagged error schemas from [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme). They work with native RPC without authentication middleware.

### Reading the signed-in user

When a handler needs the current user's name and email, declare `AuthenticatedUser` and read `SessionUser`. `Identity` keeps its `{ id }` shape; `AuthenticatedUser` supplies both services for that invocation. Its provider must return `user: { id, name, email, emailVerified }`, described by `UserSessionShape`. `SessionPolicy` types a custom provider only by its user's `id`, so a provider that leaves out another of these fields still compiles. A boundary that serves `SessionUser` then fails the request with `AuthUnavailable` and logs one error naming each missing or invalid field without its value, while the person stays signed in and operations that read only `Identity` keep working. `SessionUser.emailVerified` says whether the person has confirmed their address. Better Auth's provider reads it from the session lookup the request already makes, so a screen or operation that shows "confirm your email" or gates a feature on a confirmed address needs no second session read: an account that has not confirmed reads `false`, and the first lookup after the person follows the confirmation link reads `true`. The browser's remembered session keeps only the session, user id and grants, so an application serves the flag from its own profile query.

```ts
import { Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";

export const Account = RpcGroup.make(
	Rpc.make("Whoami", {
		success: Schema.Struct({ id: Schema.String, name: Schema.String, email: Schema.String }),
	}),
).middleware(AuthenticatedUser);

export const AccountHandlers = rpcHandlers(Account, {
	Whoami: () => Effect.map(SessionUser, (user) => user),
});

export const AccountServer = Layer.merge(AccountHandlers, authenticatedUserLayer());
```

Here `sessions` is the application's policy Layer built from the mount's `sessions`. The host provides it once to middleware and routes; custom hosts provide it with `Layer.provide(sessions)`. Merge `authenticatedUserLayer()` alongside the handler Layer when using `appHost`; the host continues to supply its id-only and optional middleware. A missing session fails with typed `Unauthorized`; rejected origins fail with `Forbidden`, and provider failures remain `AuthUnavailable`. The profile contains id, name, email and `emailVerified`, plus an optional role and permissions when the provider supplies them, without exposing the rest of the provider's user record. Handlers do not query the provider's user table.

#### Reading provider account IDs

Every session from the mount's provider carries `user.providerAccounts`, read through Better Auth's account lookup with the same credential selection and sign-in policy, so an application adds no lookup of its own. Declare `AuthenticatedUserWithProviderAccounts` on account-reading RPCs and merge `authenticatedUserWithProviderAccountsLayer()` alongside their handlers. This boundary decodes the user profile and requires a `providerAccounts` Effect from the configured provider.

```ts
import { Layer } from "effect";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { SessionUserWithProviderAccounts } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUserWithProviderAccounts } from "@shivaedev/identity/middleware.ts";
import { AuthUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { authenticatedUserWithProviderAccountsLayer } from "@shivaedev/identity/server/session.ts";

const sessions = Layer.succeed(SessionPolicy, mounted.sessions);

const githubAccount = Effect.gen(function* () {
	const user = yield* SessionUserWithProviderAccounts;
	const accounts = yield* user.providerAccounts;
	return accounts.find((account) => account.providerId === "github");
});
```

Declare `Schema.Union([AuthUnavailable, Unauthorized])` in the account-reading RPC's `error` schema: lookup failures come from the handler's Effect. An outage fails with `AuthUnavailable`; a session that expires before the lookup fails with `Unauthorized`. Neither failure exposes provider exception details.

The lookup uses the same transport headers and runs only when the handler evaluates `user.providerAccounts`. The boundary memoizes a successful result in that invocation's Effect context, including concurrent reads, without sharing it across requests or users. A failed lookup is not retained: the next read tries again. Identity-only handlers never run the accounts lookup. `SessionUserWithProviderAccountsValue.providerAccounts` is a required `Effect<readonly ProviderAccountValue[], AuthUnavailable | Unauthorized>`. Each result contains only `{ providerId: string, accountId: string }`; for example, GitHub's numeric user ID is the string `"123"`, not Better Auth's account-row id. `SessionUser` and `SessionUserValue` contain the base profile without accounts.

A custom session provider supplies `user.providerAccounts` as a lazy Effect with that same result and failure type, described by `ProviderAccountsSessionShape`. The boundary owns request-local memoization and the reduction to public IDs; custom providers need not cache or project the returned account objects.

### Reading other users' public profiles

Use `userProfiles(storage, userIds)` in server code to display the names of users who made changes. Pass the `profiles` port returned by `betterAuthMount` and a list of user IDs. Other storage implementations supply `UserProfileStorage.findByIds`, returning an Effect of public profiles or `AuthUnavailable`; the lookup has no provider dependency.

```ts
import { userProfiles } from "@shivaedev/identity/server/better-auth/userProfiles.ts";

const profiles = yield* userProfiles(mounted.profiles, changedByUserIds);
```

The Effect returns an array of `{ id, name, image }`, with `image: null` when unset and unknown IDs omitted. It reads duplicate IDs once in one storage query through Better Auth's adapter, honoring the application's model and field mappings. An empty list returns an empty array without querying storage. Each lookup reads the current profile, including names changed through Better Auth. The result never includes email, role, session or account data. A storage failure logs its cause in redacted form and fails with a generic `AuthUnavailable`, without exposing provider exception details to the caller.

### Requiring a permission

Declare application roles with `@shivaedev/access`. Each user row stores one declared role string. Supply the role set once through the existing auth configuration and reuse its returned session policy:

```ts
import { Layer } from "effect";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";

const UseTools = permission("tools.use");
const Access = roleSet(role("member", []), role("operator", [UseTools]));
const AppAuth = defineAuth({ defaultRole: "member", options: authOptions, roles: Access });
const mounted = yield* betterAuthMount(AppAuth, { origin: { allow: ["https://app.example.com"], missing: "reject" } });
const sessions = Layer.succeed(SessionPolicy, mounted.sessions);
```

For another session provider, put `roles: Access` alongside `provider` and `origin` in the host's existing `sessions` policy. The provider must read the current stored role on every invocation. `betterAuthMount`'s returned provider and its existing `/api/auth/get-session` endpoint bypass the cookie cache. That endpoint adds `user.permissions`, an array of `{ name, strength }` grants, and the request-local `SessionUser` exposes the same decoded role and grants. A missing or null stored role refuses access with `Forbidden` (HTTP 403 at the session endpoint) and logs the fix: generate and apply a frozen migration with `defaultRole`, then use `assignRole` for administrators. An undeclared non-null stored role fails as a defect naming that role. RPC request tracing logs it as a defect; `/api/auth/get-session` returns HTTP 500. Correct the stored role or restore its application declaration. Provider outages remain `AuthUnavailable`.

### Better Auth client adapters

The browser-safe client adapters turn Better Auth Promises into Effects without React or server imports. The application supplies its Better Auth client and owns UI text and session policy.

```ts
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";
import { authQuery } from "@shivaedev/identity/client/adapters/authQuery.ts";
import { authSession } from "@shivaedev/identity/client/adapters/authSession.ts";

const signIn = authCall((credentials: { email: string; password: string }, signal) => authClient.signIn.email(credentials, { signal }));
const readProviderSession = authQuery((disableCookieCache: boolean, signal) =>
	authClient.getSession({ query: { disableCookieCache }, fetchOptions: { signal } }),
);
const session = authSession((signal) => authClient.getSession({ query: { disableCookieCache: true }, fetchOptions: { signal } }));
```

The example uses the application's Better Auth client. `authCall` returns an input-to-Effect function. Its `AuthActionResult<A, E>` response shape is exported from the same module. Failures use `AuthFailure` from `@shivaedev/identity/client/AuthFailure.ts` and the closed `AuthFailureCode` schema and union from `@shivaedev/identity/client/AuthFailureCode.ts`: supported Better Auth core codes, `SIGN_IN_REFUSED` for identity's sign-in policy denial, `AUTH_UNAVAILABLE` for a failed policy check or account role seed, `RATE_LIMITED` for a code-less 429, and `UNKNOWN` for unsupported or missing codes and rejected promises. Identity's server and client read the wire codes from `authRefusals` in `@shivaedev/identity/authRefusal.ts`. The original error stays in `cause`. Applications can supply exhaustive UI text with `Record<AuthFailureCode, string>`.

Declare application refusal codes in a shared browser-safe schema and pass its literals as `authCall`'s second argument:

```ts
import { Effect, Schema } from "effect";
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";

const ApplicationCode = Schema.Literals(["MEMBERS_ONLY", "MAIL_UNAVAILABLE"]);
const signIn = authCall(
	(credentials: { email: string; password: string }, signal) => authClient.signIn.email(credentials, { signal }),
	ApplicationCode.literals,
);
type SignInFailure = Effect.Error<ReturnType<typeof signIn>>;
type Messages = Record<SignInFailure["code"], string>;
```

The failure's `_tag` remains `AuthFailure`; its `code` union includes the declared application codes, so `Messages` requires text for each one as well as the standard codes. Database-hook and email-delivery Effects return their application code and message through `BetterAuthHookError`. The mounted HTTP route preserves these refusals even when Better Auth catches an email-delivery error internally. On email sign-up, Better Auth sends the account confirmation after it saves the new user and session, so a refused confirmation answers with the refusal while both rows stay stored. Undeclared codes remain `UNKNOWN`. `AuthFailure.withCodes(ApplicationCode.literals)` supplies the corresponding native error schema when the application needs to decode a failure.

`authQuery` returns an input-to-Effect function that preserves returned provider errors and maps rejected Promises to `AuthUnavailable` from `@shivaedev/errors/taxonomy.ts`. Both call adapters pass Effect's abort signal to the supplied client function.

`authSession` returns a session Effect with the same read failures. It decodes `user.permissions` through `PermissionSession` from `@shivaedev/identity/PermissionSession.ts` while preserving the provider's session and user data. Its `SessionWithPermissions<A>` type is exported from the adapter. Missing grants stay optional, malformed grants fail with `AuthUnavailable`, and a successful `null` means signed out. The reader must return a nullable session with a `user` object; use `authQuery` for other payloads.

React's `authAction` and `authSession` consume these Effects to create atoms. See [React's Better Auth usage](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md#better-auth-actions).

#### Start from the last verified session

A returning person's app can render at once from the session it last verified, while the real check runs in the background. Pass `remember` to React's `authSession`:

```ts
import * as Atom from "effect/reactivity/Atom";
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { browserSessionMemory } from "@shivaedev/identity/client/adapters/browserSessionMemory.ts";
import { authSession } from "@shivaedev/react/client/authSession.ts";

const session = authSession(
	readSession((signal) => authClient.getSession({ fetchOptions: { signal }, query: { disableCookieCache: true } })),
	{ remember: browserSessionMemory },
);
const signOut = Atom.fn<void>()(() =>
	session.signOut(authCall((_: undefined, signal) => authClient.signOut({ fetchOptions: { signal } }))(undefined)),
);
```

After each verified answer the session memory keeps the user id, the session id, the permissions and the session's `expiresAt`, never a credential: the cookie stays the browser's. At launch the session atom answers at once with that remembered session, marked as refreshing, so `SessionBoundary` renders, connects and opens the live socket while `get-session` is on the wire. With `remember`, the atom's value is `RememberedSession | null` from `@shivaedev/identity/client/SessionMemory.ts` for remembered and fresh answers alike, so a screen cannot read a field the launch does not have. The reader must return the provider's `session.id` and `session.expiresAt`; Better Auth's `getSession` does.

When the check answers, the same user keeps the session generation and gets the fresh permissions; another user replaces the memory and starts a new generation; a signed-out answer wipes the memory before the atom answers `null`, so the signed-out screen never renders with a session still remembered. A check that fails, for example without a network, keeps the remembered session rendering instead of failing the launch. Past the remembered `expiresAt` the memory is wiped and ignored, and the launch waits for the check. Wrap the sign-out request in `session.signOut`: when the request succeeds the memory is wiped at once, so a relaunch starts without a remembered session even when the session check after the sign-out never answers. `forgetSession` in the same module is the one wipe behind sign-out, another user, a signed-out answer and a passed expiry. When the `remember` Layer also supplies contract's `QueryStorageProvider`, such as `Layer.merge(browserSessionMemory, browserQueryStorage)`, `forgetSession` wipes the device's stored query results too; React's [stored results](https://github.com/ShivaeDev/platform/tree/main/packages/react#keep-query-results-across-a-reload) describe the rest.

What this means for the people using the app: until the check answers, the shell renders with the remembered user and permissions. After someone signs out elsewhere or their session is revoked, a device still shows its shell at its next launch for one round trip, and while it stays offline until the session's expiry; the host still refuses every call from the ended session, so only what the device already holds can show. A user id and their grants rest in the browser's local storage. When the refreshed session changes the grants, React's `PermissionBoundary` reruns the router's guards, so a screen that needs a removed grant is replaced by the refusal without a navigation.

`browserSessionMemory` stores the session under one `localStorage` key. Another platform supplies its own `SessionMemory` Layer with `read`, `write` and `clear`.

### Auth tables owned by another migrator

An application moving from Prisma can keep Prisma in charge of its auth tables while adopting identity's mount. Apply the existing migrator first, then run `assertBetterAuthSchema` as a startup guard before `betterAuthMount`. Both use the same application `SqlClient`; keep Better Auth's table and field mappings aligned with the existing schema.

```ts
import { Effect } from "effect";
import { assertBetterAuthSchema } from "@shivaedev/identity/server/better-auth/assertSchema.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";

const AppAuth = defineAuth({
	options: {
		account: { modelName: "Account" },
		emailAndPassword: { enabled: true },
		session: { modelName: "Session" },
		user: { modelName: "User" },
		verification: { modelName: "Verification" },
	},
});

const authentication = Effect.gen(function* () {
	yield* assertBetterAuthSchema(AppAuth);
	return yield* betterAuthMount(AppAuth);
});
```

Provide the SQL Layer and `memoryStore`, and supply the secret as for any mount. The guard fails in the Effect error channel with `BetterAuthSchemaDrift` from the assertion module; its `missing` array names missing tables and columns, such as `column User.emailVerified`. This failure stops acquisition before the mount starts, preserving the actionable schema diagnostic instead of the provider's generic `AuthUnavailable`. Extra application columns can stay in the auth tables. The mount reads existing sessions without changing the schema or taking over its migrations.

This is a migration step towards identity's frozen auth migrations. While Prisma owns the tables, make schema corrections in Prisma. When ownership moves, preserve the existing schema baseline in the application's migration history and use the frozen workflow below for subsequent auth changes. Generate each addition against a disposable database with the previously shipped schema applied, and register it with the application's numbered SQL migrations. Keep one migrator responsible for each auth schema change.

### Frozen auth migrations

Generate each auth migration once, review its SQL and commit the generated module. `generateBetterAuthMigration(AppAuth)` takes the auth declaration, reads the current PostgreSQL schema through `SqlClient` and returns a TypeScript migration module. It does not apply the migration. The module imports only native Effect and executes fixed SQL on the migrator's transaction connection. Later auth option changes and Better Auth upgrades cannot change its SQL.

Start with a disposable PostgreSQL database containing only your previously shipped migrations. For the first auth migration that means an empty auth schema. In a scoped generation script with `postgresLayer` and Node services provided:

```ts
import { FileSystem } from "effect";
import { generateBetterAuthMigration } from "@shivaedev/identity/server/better-auth/migrations/generate.ts";

const fs = yield* FileSystem.FileSystem;
const source = yield* generateBetterAuthMigration({ options: { emailAndPassword: { enabled: true } } });
yield* fs.writeFileString("src/server/migrations/0001_auth.ts", source, { flag: "wx" });
```

Apply `0001_auth` through `migratePostgres`. When options change, such as adding `user.additionalFields.role`, keep `0001_auth` unchanged. Generate a new file against a database with the previous migrations applied:

```ts
const source = yield* generateBetterAuthMigration({
	options: {
		emailAndPassword: { enabled: true },
		user: { additionalFields: { role: { type: "string", required: true, defaultValue: "member" } } },
	},
});
yield* fs.writeFileString("src/server/migrations/0002_auth_roles.ts", source, { flag: "wx" });
```

Review and commit `0002_auth_roles`, then apply it with the other numbered migrations. If the app uses Quality, `boundaries/auth-sql` recognizes the generated file by its `do $auth_migration$` block in the migrations folder, so it owns auth DDL without configuration, while application queries continue to use identity. For identity-managed roles, pass the declaration with its `defaultRole` instead of configuring the field yourself; its generated SQL also freezes the default, null backfill and NOT NULL constraint.

A numbered migration calling `getMigrations(authOptions)` live is **not frozen**, even if it copies the options into that file: the installed Better Auth version still decides the DDL. `migrateBetterAuth` is also live; use it for disposable test setup, not shipped migrations. It executes the compiled DDL with sql's `sqlScript` on the native SQL connection. Generated modules carry their own PostgreSQL `DO` block instead of importing `sqlScript`, so a later Platform release cannot change a committed migration.

If an application-authored numbered migration calls `auth.api`, create its adapter inside the migration Effect, and its mount there too when using Effect hooks. It then uses the migrator's transaction connection: auth reads and writes can follow auth-table DDL without waiting for another connection, including with a one-connection pool. Reusing a startup adapter instead can wait on the migration's table locks or exhaust the pool.

After applying all numbered migrations in an isolated story database, check them against the current options:

```ts
import { assertBetterAuthSchema } from "@shivaedev/identity/server/better-auth/assertSchema.ts";

yield* assertBetterAuthSchema(AppAuth);
```

`assertBetterAuthSchema` fails with `BetterAuthSchemaDrift`, whose `missing` entries name missing tables, columns and configured indexes, incompatible column types and missing NOT NULL constraints. It also reports an optional field whose existing non-null column has neither a database default nor an auth field default. With the declaration's `defaultRole` it checks the role default; passing a declaration without it skips that check. A newly added `user.role` reports `column user.role` until the next migration is generated **and applied**. Generation follows Better Auth's additive migration planner; type and nullability changes may require reviewed, application-authored SQL in a new migration. The check does not compare arbitrary application constraints or detect changes to default functions.

The starter ships checked-in SQL for its auth migrations and checks all numbered migrations against current auth options in its PostgreSQL stories.

### Adopting stored roles with existing users

Identity declares `user.additionalFields.role` when the auth declaration has `roles` and `defaultRole`. Choose a default from your application's role set, such as `member`. It is a required string and cannot be supplied by sign-up input. No `additionalFields` entry or Better Auth `admin()` plugin is needed.

1. Generate a new numbered application migration with `generateBetterAuthMigration({ defaultRole: "member", options: authOptions })`, following the frozen workflow above. Run it before deploying the mount with roles. PostgreSQL fills existing users when the column is added; identity also fills null roles when adopting a nullable role column. Both fresh and upgraded schemas finish with a `text NOT NULL DEFAULT 'member'` column. The migration keeps existing non-null roles.
2. Add `roles: Access` and `defaultRole: "member"` to the auth declaration, using the same default as the migration. New users get that role. Remove any app-owned role field configuration and the admin plugin if you used it only for roles.
3. In a trusted server-side bootstrap process, call `assignRole(AppAuth, existingUserId, "admin")` to make the first administrator. Provide the application's SQL Layer, as for other role changes. Alternatively, configure `accountRoleSeed` on the mount for named provider accounts. `Access` must declare `admin` with the permissions that administrator needs, including `AssignRoles` to manage other users. Do not expose the bootstrap process as an unauthenticated endpoint.

```ts
import { assignRole } from "@shivaedev/identity/server/better-auth/assignRole.ts";
import { generateBetterAuthMigration } from "@shivaedev/identity/server/better-auth/migrations/generate.ts";

const migrationSource = yield* generateBetterAuthMigration({ defaultRole: "member", options: authOptions });

const changed = yield* assignRole(AppAuth, existingUserId, "admin");
```

Use a numbered migration for schema adoption and a separate bootstrap command for the assignment. Existing sessions read the stored role on their next request. In an isolated story database, `const storage = yield* authTestDatabase; yield* storage.migrate({ options: authOptions })` builds the schema without a role field when the options omit it; store users through `signedInUser`, then call `storage.migrate({ defaultRole: "member", options: authOptions })` to exercise adoption without writing SQL against auth tables.

### Permission middleware

Declare a native middleware service for each required permission and provide its Layer beside the handlers:

```ts
import { Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { permissionLayer } from "@shivaedev/identity/server/permissionLayer.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";

class ToolsPermission extends permissionMiddleware<ToolsPermission>()("app/ToolsPermission", UseTools) {}
const Tools = RpcGroup.make(Rpc.make("tools", { success: Schema.String }).middleware(ToolsPermission));
const handlers = rpcHandlers(Tools, { tools: () => Effect.map(SessionUser, (user) => user.email) }).pipe(
	Layer.provideMerge(permissionLayer(ToolsPermission)),
);
```

The middleware resolves and checks the session on every request before invoking the handler. It provides `Identity` and `SessionUser`, rejects signed-out callers with `Unauthorized`, and rejects missing grants with `Forbidden` in its declared error channel. Access evaluates an exact permission name: an `any` grant covers an `own` check, while an `own` grant does not cover an `any` check. Open streams recheck their required permission at the session revalidation interval and end with `Forbidden` after its removal.

For HTTP routes, use `permissionRoute(UseTools)` around an Effect handler. Pass several permissions, as in `permissionRoute(UseTools, ManageTools)`, to admit a caller holding any of them; a caller holding none is refused with 403. Handlers yield `HttpServerRequest` from the environment when they need the request. It uses the same transport session and Origin policy, returns 401 for missing sessions, 403 for missing grants or refused Origins, and 503 for `AuthUnavailable`. Those rejections carry `Cache-Control: private, no-store`. The handler's response and typed failures pass through unchanged.

```ts
import { HttpRouter, HttpServerResponse } from "effect/http";
import { permissionRoute } from "@shivaedev/identity/server/adapters/permissionRoute.ts";

const routes = HttpRouter.use((router) =>
	router.add("GET", "/tools", permissionRoute(UseTools)(Effect.map(SessionUser, (user) => HttpServerResponse.text(user.email)))),
);
```

To enforce a grant inside a handler, call `yield* requirePermission(permission)` from `@shivaedev/identity/server/requirePermission.ts`. It reads `SessionUser` from the environment and fails with `Forbidden` when the session's resolved grants lack the permission; permission middleware runs this same check before the handler and again at every stream recheck. An operation on one record reads that record's owner and calls `yield* requireAccess(UseTools, record.ownerId)` from `@shivaedev/identity/server/requireAccess.ts`, which requires the `own` grant when the session user owns the record and its `any` override otherwise. Keep these resource decisions in the handler or domain service. Browser interfaces ask `can(session, permission)` from `@shivaedev/react/can.ts`, or `useCan()` from `@shivaedev/react/adapters/permissionBoundary.ts`, over the client session's grants; the server always resolves its own grants.

### Session-scoped contract keys

For self-only features, define the module with `keyScope: "session"` and `subject: selfSubject`, as in `defineModule({ keyScope: "session", name: "preferences", operations, subject: selfSubject, wire })`. The client registry owns cache isolation. Server subscriptions use the same plain record, list and bucket keys as repository writes. Handlers read their owner from `Subject`, and queries need no additional session keys. Matching keys trigger each subscriber's read policy before it can receive a hint or result; shared dependencies can cause authorized rechecks across accounts.

The host's generated `$changes` handler accepts `{ queries: [{ query: "get", payload: { id: "theme" } }] }` and resolves the declared query dependencies during that subscription invocation. It accepts no physical subscription keys or caller-selected scope.

`authenticatedLayer`, `authenticatedUserLayer`, `authenticatedUserWithProviderAccountsLayer` and `permissionLayer` run command invalidation inside the authenticated invocation. Successful commands publish plain keys after the handler returns and omit keys the handler's transactions already published. Keys that must commit atomically with a write come from the stored model's `bucket()` fields and the repository, rather than command `invalidates`. A rejected transaction publishes no keys.

Declared-key publication retries twice, after 50 ms and 100 ms, without rerunning the handler. Exhausted retries preserve the committed result. On a database-backed host, they mark local live streams for Resync and attempt a broadcast Resync on the PostgreSQL change channel. If that broadcast also fails, the server logs that other hosts may remain stale. There is no durable replay: a remote host whose listener remains healthy cannot discover a notification that never reached PostgreSQL. A client reconnect reconciles its streams.

Hosted applications let `appHost` own `$changes`: neither a defined module's handlers nor handlers built with `rpcHandlers(Api.application, ...)` from `@shivaedev/server/rpcHandlers.ts` serve it. A custom host that serves `$changes` itself, without `appHost`, builds its handlers with the native `toLayer`. A custom change handler accepts query references and resolves them inside `Stream.unwrap`, after authentication has provided `Identity`:

```ts
import { Effect, Stream } from "effect";
import { resolveChanges } from "@shivaedev/identity/server/resolveChanges.ts";

const changesRpc = Api.requests.get("preferences.$changes")!;
const handlers = Api.toLayer({
	"preferences.$changes": ({ queries }) =>
		Stream.unwrap(Effect.map(resolveChanges(changesRpc, queries), (subscription) => changes.subscribe(subscription))),
	"preferences.get": getPreference,
	"preferences.save": savePreference,
});
```

Here `changes` is the application's `makeLiveServer` service. Pass the native RPC definition to `resolveChanges` so its typed failures and required services follow the policies declared by that contract. Keep `resolveChanges` in the invocation; resolving it while building a shared Layer would lose request identity. Pass the authorized subscription to `changes.subscribe`; it uses the query scopes to identify affected references and rechecks the same policies before hints leave.

Custom authentication middleware validates the transport session and supplies `Identity` and `CurrentViewer`:

```ts
import { Effect, Layer, Option } from "effect";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { Identity } from "@shivaedev/identity/identity.ts";

const authentication = Layer.succeed(MyAuthentication, (effect, { headers, rpc }) =>
	Effect.gen(function* () {
		const session = yield* requireTransportSession(headers, rpc);
		return yield* effect.pipe(
			Effect.provideService(CurrentViewer, Option.some({ id: session.user.id })),
			Effect.provideService(Identity, { id: session.user.id }),
		);
	}),
);
```

`MyAuthentication` declares `provides: Identity` and its authentication errors. It supplies the validated session viewer through `CurrentViewer`; contract groups carry their read-policy guard into native `RpcServer` hosts and the application host, evaluating ordinary query policies once per request. Custom hosts serve the contract group directly. Session middleware supplies identity and session validity; the contract guard owns read-policy evaluation. `requireTransportSession` is the application's session validation; use `transportHeaders` or `resolveSession` to read HTTP or WebSocket transport credentials. The identity comes from that validated session on each invocation.

The application host installs `CommandGuard` from `@shivaedev/contract/CommandGuard.ts` inside authentication middleware and supplies `commandGuardLayer(publishCommand)`, with `publishCommand` from `@shivaedev/server/publishCommand.ts`. Custom hosts serve `yield* guardCommands(group)` with that layer to publish declared command changes. Identity and tracing middleware do not publish changes. If a raw SQL transaction explicitly announces dependencies, use `invalidationKeys(keys)` with `invalidateOnCommit` inside `transact` so automatic command invalidation can deduplicate the same physical keys.

### Session freshness in streams

`authenticatedLayer`, `authenticatedUserLayer`, `authenticatedUserWithProviderAccountsLayer`, the role layers and signed-in `maybeAuthenticatedLayer` calls revalidate live RPC streams every 30 seconds by default, using the original transport headers. A signed-out, revoked or expired session ends the stream with `Unauthorized`, including an idle stream and a subscription receiving a change hint. A session-backed host reloads the current session for each change hint and supplies its current roles and permissions to the read policy and any pushed query rerun. A signed-in viewer whose query read policy now refuses receives a `QueryReadDenied` delivery on the established subscription. That subscription remains open and resumes delivery on a later authorized hint. Session intervals use Effect’s Clock, so advancing `TestClock` drives revalidation; batched session lookups do not need another clock advance. With a session store that reflects sign-out immediately, delivery can continue for up to that interval plus the session lookup time after sign-out. Provider cookie caching or secondary storage can add their own delay; keep Better Auth's cookie cache disabled for database-backed revocation.

Set `streamRevalidationInterval` in the `SessionPolicy` Layer to an Effect `Duration.Input` to change the interval for middleware using that policy:

```ts
import { Layer } from "effect";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
const sessions = Layer.succeed(SessionPolicy, { ...mounted.sessions, streamRevalidationInterval: "5 seconds" });
```

An `AuthUnavailable` failure during revalidation ends the stream with `AuthUnavailable`. Initial session lookup failures also reject the subscription. Unary calls resolve their session once per call. `MaybeAuthenticated` streams that start anonymous continue without a session monitor; a signed-in optional stream ends with `Unauthorized` when its session is removed. Callers can subscribe again to continue anonymously.

### Transport headers and request ids

Session resolution reads `HttpServerRequest`: the HTTP POST or WebSocket upgrade request. Credentials and Origin supplied inside an RPC message cannot replace those transport headers. An application-owned middleware can use `transportHeaders(rpcHeaders)` for the same source of headers.

Tracing uses the RPC headers for correlation. `requestTracingLayer()` accepts `x-request-id`. Missing, malformed or oversized values receive generated 32-character lowercase hexadecimal ids. A request id reaches the `RequestId` service, log annotations as `requestId`, and the server span as `request.id`; the RPC method reaches both as `rpc.method`.

Caller-chosen request ids are correlation data. Keep authorization tied to the authenticated identity.

The app host of `@shivaedev/server` adds this tracing to its RPC group and continues the caller's W3C trace; react's [action tracing](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md#trace-an-action-across-rpcs) follows one browser action through RPC, SQL and a queued job.

### Reference users from app tables

App tables reference users by foreign key. Import `userReference` for the default Better Auth user table and id column, and use native Effect SQL identifiers in the app's migration:

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { userReference } from "@shivaedev/identity/server/better-auth/userReference.ts";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table notes (
		id serial primary key,
		user_id text not null references ${sql(userReference.table)} (${sql(userReference.column)}) on delete cascade,
		title text not null
	)`;
});
```

Run the auth schema migration before the app migration. Use `ON DELETE CASCADE` to delete owned rows with their user, or a nullable `user_id` and `ON DELETE SET NULL` to retain rows without an owner. Mark the column's model field with `owner` as well: the foreign key tells PostgreSQL what to do when the user row goes, and the owner mark tells identity which rows to [export and erase](#export-and-erase-a-persons-data), including in tables whose owner column has no foreign key. `userReference` describes the default PostgreSQL mapping, so an application that customizes Better Auth's user table or id column must use its own mapping. Account reads and writes still go through identity; the foreign key grants no access to auth data. Quality's `boundaries/auth-sql` accepts these references while rejecting other auth SQL outside the configured owners.

### Export and erase a person's data

Identity learns which rows belong to a person from the owner marks on the application's sql models: each model whose field is marked with `owner` from `@shivaedev/sql/owner.ts` and that has a repository is reported to the host, as the [sql README](https://github.com/ShivaeDev/platform/tree/main/packages/sql#the-field-that-names-a-rows-owner) describes. There is no registration per domain. Build the account data once from the application's auth declaration:

```ts
import { accountData } from "@shivaedev/identity/server/better-auth/accountData.ts";
import { AppAuth } from "#server/AppAuth.ts";

const data = accountData(AppAuth);

const checkCoverage = data.check;
const exportAccount = data.exportAccount;
const eraseOwnedRows = data.eraseOwnedRows;
```

`exportAccount(userId)` returns `{ account, owned }`. `account` holds the person's profile fields, linked-account identifiers and session metadata from Better Auth's tables, with timestamps as native Effect UTC values; passwords, access tokens, refresh tokens and session tokens are left out by explicit field selection. `owned` holds one `{ table, rows }` entry per owned model, ordered by table, with every row whose owner field holds the user id, encoded through the model's `json` variant. A field without a JSON variant, such as a `serverOnly` field, is never read, so it cannot reach the export. A table with none of the person's rows keeps its empty entry. Identity's own account preferences are an owned model too.

`eraseOwnedRows(userId)` deletes every owned row of the person. It reads PostgreSQL's foreign keys between the owned tables and deletes the rows that reference a table before the rows they reference, so `RESTRICT` and `NO ACTION` keys between owned tables need no hand-kept order. It opens no transaction of its own: run it inside the caller's `transact` from `@shivaedev/sql/transact.ts`, and a failure anywhere in that transaction leaves every row in place. When `RESTRICT` or `NO ACTION` keys between owned tables form a cycle, it fails with `OwnedTableCycle` from `server/account-data/OwnedTableCycle.ts`, naming the tables as `schema.table`, before it deletes anything. It erases owned rows only; the auth user and Better Auth's own tables stay for the [account deletion](#delete-an-account) that runs after it.

`check` fails with `UncoveredUserColumns` from `server/account-data/UncoveredUserColumns.ts` when a column refers to the person but nothing covers it. A column refers to the person when its foreign key points at the auth user's id or at an owned model's owner column. It is covered when it is an owned model's owner column, when its foreign key is `ON DELETE SET NULL` (such a row, an authored-by row for example, is not the person's: it stays without them and is not in their export), or when it belongs to one of Better Auth's tables. The error's `columns` names each `{ schema, table, column }` once, from every schema. `exportAccount` and `eraseOwnedRows` run the check first, so a new column whose foreign key points directly at the person, or at an owned model's owner column, fails them until an owner mark or a `SET NULL` key covers it. Run `check` against the migrated database in a startup check or a PostgreSQL story too, after the application's repositories are built under `collectRepositoryModels` from `@shivaedev/sql/RepositoryModels.ts`; `appHost` provides that collector, so an operation it serves sees every owned model.

Know what the check does not see before you rely on the export:

- Every table Better Auth's options declare is exempt, plugin tables such as passkeys, two-factor secrets or organization members included, and `account` holds only the profile fields listed above, the user's linked accounts and their sessions. Plugin tables and extra user fields, such as the admin plugin's role and ban fields, are not in the export; an application that wants them adds them to the result in its own export handler.
- A table that reaches the person only through another table's key, such as an attachments table whose key cascades from an owned notes table, passes the check and is not exported; erase removes its rows through the cascade when it deletes the notes. Give such a table an owner column and mark it, and it is exported and erased like any owned table.
- A row that reaches the person only through an `ON DELETE SET NULL` column stays after the account is deleted, with that column set to null, and is not in the person's export.

Outside a host, a job or script must provide `collectRepositoryModels` itself and build its repositories under it. Without the collector no owned model is recorded, so `exportAccount`, `eraseOwnedRows` and `check` fail with `OwnedModelsUncollected` from `server/account-data/OwnedModelsUncollected.ts`, whose message names the missing Layer, instead of passing with nothing owned.

PostgreSQL sees only foreign keys, so a table whose owner column has none is covered by its owner mark alone, and a table the application reaches only through raw SQL needs a repository on a model with an owner mark to be exported and erased. The user reference is the auth declaration's user table, so a customized `user.modelName` needs nothing more, and its `id` column in the `public` schema. The account handler supplies the authorized user's id; these server APIs do not authenticate callers.

### Delete an account

`Account` from `@shivaedev/identity/Account.ts` is a defined module, which is server code: register it as `module: Account` with `services: accountDeletion(AppAuth)`, using `accountDeletion` from `@shivaedev/identity/server/better-auth/accountDeletion.ts`. Its `identity.account.delete({ password })` command deletes the signed-in person's account. When the declaration passed to `accountDeletion` has `roles`, as a `defineAuth` declaration with roles does, the command takes the same transaction lock as `assignRole` and refuses the final holder of `AssignRoles` with `PreconditionFailed` while another user exists, asking them to give the role to someone else first; the only remaining user may always delete their account. The command's password is a `Redacted<string>`, so a client wraps it with `Redacted.make` and the JSON on the wire stays a plain string. The command needs the `AuthenticatedUser` middleware, the application's `SqlClient` and `Reactivity`, which `appHost` provides, the rate-limit `Store` the application declares once in one registration's `ports`, and the owned models the host collects. Browser code imports the client contract under the same name from `@shivaedev/identity/generated/Account.ts`; give the command to a form hook such as React's `useCreate`, so a refused password shows on the password field. The form holds the password as a `Redacted<string>` and `useField` binds it as the plain string, as the form guide's [secret inputs](https://github.com/ShivaeDev/platform/tree/main/packages/form#secret-inputs) show; start it with `initialValues: { password: Redacted.make("") }`.

The command runs these steps in order; steps 3 and 4 are the erasure the `UserDirectory`'s `deleteUser` shares:

1. It admits three attempts per person in ten seconds through [`@shivaedev/rate-limit`](https://github.com/ShivaeDev/platform/tree/main/packages/rate-limit#readme), in that one store, the budget Better Auth gives `/change-email` and its other password-checked routes. A further attempt is refused with `TooManyRequests` before the password is checked, and a form hook shows its message, `Too many attempts. Wait a moment and try again.`, as a notice. The window starts at the first attempt and every attempt counts, so a correct password within the budget still deletes.
2. It checks the person's current password with the verifier the declaration's options configure, Better Auth's own unless `emailAndPassword.password.verify` replaces it. A missing, overlong or wrong password is refused with `BadRequest` on the `password` field, and an account without a credential password with `PreconditionFailed`; nothing is deleted.
3. One `transact` runs the application's hand-over, then [`eraseOwnedRows`](#export-and-erase-a-persons-data), then deletes the person's auth rows: the user row, whose `ON DELETE CASCADE` keys remove their sessions and sign-in accounts, and the verification rows Better Auth writes for them. Those are the rows whose value is their id, such as a password-reset token, the `email-verification`, `sign-in` and `forget-password` codes of their exact address, and the change-email and two-factor codes that start with their id.
4. On commit it announces `userKeys`, `roleKeys` and `sessionKeys`, so live readers refresh. The person's next session check answers signed out, which makes a remembered session forget itself, and their next protected request is refused with `Unauthorized`.

The hand-over is the application's policy for rows that other people keep, such as a shared household that passes to another member. It is an application service written with `defineService` whose `handOver(userId)` operation yields its own dependencies; pass its tag to `accountDeletion` and provide its Layer, and leave both out when nothing is handed over. The deletion calls it inside its transaction, so its writes commit or roll back with the rest:

```ts
import { Layer } from "effect";
import { Account } from "@shivaedev/identity/Account.ts";
import { accountDeletion } from "@shivaedev/identity/server/better-auth/accountDeletion.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { HouseholdHandOver } from "#server/households/handOver/service.ts";

export const accountRegistration = {
	module: Account,
	services: accountDeletion(AppAuth, { handOver: HouseholdHandOver }).pipe(Layer.provide(HouseholdHandOver.layer)),
} satisfies AppModule;
```

The deletion reads only the declaration's options, to verify the password and find the auth and owned tables, so a declaration whose plugins need values known only at runtime, such as a URL from Config, is built inside the Layer: `services: Layer.unwrap(Effect.map(appAuth, accountDeletion))`, where `appAuth` is the Effect that reads that Config and returns the declaration. The same Effect gives the mount its declaration.

A failing hand-over, a failing erase or a failing auth delete rolls everything back: the person keeps every row and still signs in with the same password. The command answers `InternalServerError` and the host reports the cause, because these failures are the application's to fix rather than the person's.

The mount closes Better Auth's `/delete-user` and `/delete-user/callback`, even when the options enable `user.deleteUser`, and the admin plugin's `/admin/remove-user`, so this command is the one HTTP route that deletes an account. Better Auth deletes outside any transaction and erases no owned rows, and its `user.delete.before` hooks do not run here: move such a hook's body into the hand-over. Server code that calls Better Auth's `auth.api` directly is not covered by the closed routes.

The deletion reads and writes Better Auth's tables through the application's SQL client. Once it commits, none of the person's sessions resolves a `SessionUser`, with sessions in the database, in Better Auth's cookie cache or in `secondaryStorage`, with or without `storeSessionInDatabase`. Their database sessions go with the user row, and identity resolves every request past the cookie cache. With `secondaryStorage`, the last step inside the transaction makes the same writes Better Auth makes when it revokes a user's sessions there: it records the revocation time Better Auth's session lookup checks, which alone ends every session created before the deletion, and deletes the sessions the store lists for the person, whether its client returns that list as JSON text or already parsed. It also deletes the `email-verification`, `sign-in` and `forget-password` codes of their exact address there; a password-reset token, change-email or two-factor code kept in `secondaryStorage` is keyed by what only the email holds, so it stays until it expires and names an id that no longer exists. Better Auth's own `/get-session` route still answers from the cookie cache until it expires when the declaration states no roles, so a browser session check can report the person signed in while every request is refused. Accounts that sign in only through a provider have no password to confirm with and are refused.

### Signed-in story preconditions

A feature story starts signed in with `mintUser` from `@shivaedev/test-kits/identity/adapters/betterAuth.ts`. It reads the application's auth declaration, so the minted user lives under the same options and roles as production:

```ts
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { AppAuth } from "#server/AppAuth.ts";

const { user, headers, cookies } = yield* mintUser(AppAuth, host, "alice", { role: "owner" });
```

`host` is `{ origin, secureCookies? }`: the origin the story's requests use and whether the host sets secure cookies, which defaults to an `https:` origin. `mintUser` builds a test-only mount from the declaration with Better Auth's `testUtils()` plugin added, that origin as `baseURL`, that cookie choice and `AUTH_TEST_SECRET` from the same module as its secret; run the story's host with `BETTER_AUTH_SECRET` set to `AUTH_TEST_SECRET`. It then saves `alice@app.test` named `alice` with the given role, or the declaration's default role, and mints a session as `signedInUser` below does. `storyAuth(AppAuth, host)` returns that test-only Better Auth instance for `signInAgain`, `passwordUser` or `signedInUser` with provider accounts. The test-only mount runs none of the host's hooks or role seed; mint through the host's own instance when the story needs them. Keep `testUtils()` out of the production declaration.

Use `authTestDatabase` from `@shivaedev/identity/server/better-auth/testDatabase.ts` when a story needs observations or faults in the default Better Auth PostgreSQL schema. It returns Effect readouts `users` (IDs and emails) and `sessions` (IDs, user IDs and emails), plus `migrate(declaration)`, `roleColumn` (PostgreSQL type, nullability and default), `userRoles` (emails and roles), and the test-only faults `expireSessions(userId?)`, `omitImageColumn` and `omitRole(userId)`. The last fault makes a role nullable and clears that user's role to model a partial migration. Pass a user id to expire only that user's sessions, or call `expireSessions()` to expire every session. It never returns tokens, password hashes or provider credentials. These fixtures assume the default table and column mappings and read `SqlClient` from the Effect environment; use only an isolated test database. Application stories keep their auth SQL in this provider-owned boundary.

`authTestDatabase` also exposes `sessionsFor(userId)`, returning that user’s stored sessions as `{ id, expiresAt, expired }`. `expiresAt` is a native Effect UTC value; `expired` compares it with Effect’s current clock. Expired sessions remain visible until removed. Revocation deletes a session, so its id disappears from this readout; it keeps no revocation history. For expiry stories, advance `TestClock` to the minted session’s expiry instead of rewriting storage timestamps. Identity’s Better Auth session provider, session administration list and expired-session sweep use Effect’s clock. Sessions minted by `signedInUser` take their expiry from Effect’s Clock and Better Auth’s configured session lifetime. Better Auth’s own auth endpoints, direct `testUtils` calls and session refresh still use the provider’s clock.

```ts
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";

const mounted = yield* betterAuthMount(AppAuth, { roleSeed });
// Serve mounted.routes and mounted.sessions through appHost.
const { user, headers, cookies } = yield* signedInUser(mounted.auth, {
	email: "member@example.test",
	name: "Member",
	providerAccounts: [{ providerId: "github", accountId: "123" }],
});
```

`signedInUser` takes any Better Auth instance, including the host's own, which needs no `testUtils()` plugin. It saves the supplied user fields, creates each optional `providerAccounts` entry through Better Auth's internal adapter, then mints a session without OAuth or password hashing. The mounted session-create hooks run, including the application's role seed's `onSignIn`; create the provider accounts in the precondition so the real role seed can find them. Omit `role` to use the app's default role and let its role seed assign grants. An entry may also carry `accessToken`, `refreshToken`, `idToken`, their expiry dates and `scopes`; tokens are encrypted as Better Auth's OAuth callback stores them when the auth options set `account.encryptOAuthTokens`, so `auth.api.getAccessToken` returns them. An entry never carries a password. Omitting `providerAccounts` creates only the user and session.

The Effect returns Better Auth's login result: the user, session, signed request headers, browser cookies and token. Send `headers` to the real host, pass `cookies` to an HTTP visitor's `seedCookies` after minting with the visitor's public URL as `origin`, or pass them to test-story's `seedCookies` in a DOM story after setting its host location with `domFetch`. Minting uses the story's Effect Clock. If the story also calls Better Auth's auth endpoints, start its TestClock at the present because those endpoints still check the provider's wall clock. The starter's app and cookie story kits select that default; stories can still pass an explicit `clock`. Keep a real sign-in story for each sign-in flow; feature stories start from the minted precondition.

`passwordUser(auth, { email, passwordHash, ...fields })` saves a user and a credential account with a precomputed hash, without hashing or minting a session. Generate the hash once with the application's configured password hasher and keep it as a test fixture alongside its matching password. Then sign in through `/api/auth/sign-in/email` with that password: Better Auth still runs real password verification. A wrong password is refused. Identity's native-session stories use this precondition. The auth instance needs no testing plugin. The existing `passwordUser(auth, { email, password, ...fields })` form hashes with the configured hasher; choose either `passwordHash` or `password`, never both.

Call `yield* signInAgain(auth, userId)` from `@shivaedev/test-kits/identity/adapters/betterAuth.ts` to mint a fresh session for an existing user after a long story clock jump. It returns the same login shape as `signedInUser` and sets expiry from the caller’s Effect Clock and the configured session lifetime. Replace the visitor’s request headers or seed the returned browser cookies.

Use `storedProviderAccounts(auth, userId)` from `@shivaedev/test-kits/identity/adapters/providerAccounts.ts` to observe credential storage through Better Auth's internal adapter. It returns account and provider IDs with `hasAccessToken`, `hasRefreshToken`, `hasIdToken` and `hasPassword` booleans. It never returns token values, passwords or password hashes. A DOM story kit that exposes its test auth instance and a session readout can use both helpers:

```ts
import { Effect } from "effect";
import { expect } from "vitest";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { storedProviderAccounts } from "@shivaedev/test-kits/identity/adapters/providerAccounts.ts";

const member = app.trait("account", "a member starts signed in with GitHub", function* ({ auth }) {
	const { cookies } = yield* signedInUser(auth, {
		email: "member@example.test",
		name: "Member",
		providerAccounts: [{ providerId: "github", accountId: "123" }],
	});
	yield* seedCookies(cookies);
});

app.it("the member's provider account stores no credentials", [member], function* ({ session, story }) {
	const { user } = yield* session();
	const accounts = yield* Effect.promise(() => storedProviderAccounts(story.engine.auth, user.id));
	expect(accounts).toStrictEqual([
		{
			providerId: "github",
			accountId: "123",
			hasAccessToken: false,
			hasRefreshToken: false,
			hasIdToken: false,
			hasPassword: false,
		},
	]);
});
```

With database-backed sessions and cookie caching disabled, revocation rejects that same minted session on the next protected HTTP or RPC request. Cookie caching and secondary storage can change revocation timing.

### Deliver typed auth emails

Give `betterAuthMount` one `emails` configuration instead of four Better Auth callbacks. The application supplies absolute route URLs and a delivery Effect; it owns the transport and message text. To send them through a durable job queue with default copy, declare them with `authEmailQueue` from `@shivaedev/email/server/authEmailQueue.ts`, which returns this configuration together with the queue's producer and worker Layers; see the email package's [auth email section](https://github.com/ShivaeDev/platform/blob/main/packages/email/README.md#send-better-auths-emails).

```ts
const mounted = yield* betterAuthMount(AppAuth, {
  emails: {
    routes: {
      ConfirmAccount: "https://app.example/confirm-account",
      ApproveEmailChange: "https://app.example/approve-email-change",
      ConfirmNewAddress: "https://app.example/confirm-new-address",
      ResetPassword: "https://app.example/reset-password",
      AccountAlreadyExists: "https://app.example/sign-in",
    },
    deliver: (message) => mailer.deliver(message),
    window: "1 minute",
    windows: { ConfirmAccount: "2 minutes", ResetPassword: "5 minutes" },
  },
});
```

`AuthEmail` from `server/better-auth/emails.ts` is a union discriminated by `_tag`: `ConfirmAccount`, `ApproveEmailChange`, `ConfirmNewAddress`, `ResetPassword` and `AccountAlreadyExists`. Each message carries `user` and `url`. The `url` and every `token` are `Redacted<string>` so delivered messages keep their links and tokens hidden in logs and traces. Read them with `Redacted.value(message.url)` or `Redacted.value(message.token)` only when rendering the email or submitting the token. All except `AccountAlreadyExists` carry `token`; both change messages also carry `newEmail`, decoded inside identity for the reused verification callback. The new-address message's `user.email` is the destination address. The app URL preserves its own query parameters and receives the token in a `token` query parameter. When Better Auth supplies a continuation in its email link, identity copies it into `callbackURL` on the app link, replacing a configured `callbackURL` only when the continuation resolves to that app route's origin. Relative and absolute same-origin continuations are accepted; off-origin continuations are omitted even when Better Auth trusts that origin. Duplicate sign-up emails read `callbackURL` from the sign-up request supplied by Better Auth; server-side calls without a request keep their configured sign-in route. A confirmation page forwards both `token` and `callbackURL` to Better Auth's verification API so verification continues to the requested page, such as an invitation. A reset page submits the token with the new password to the reset API and uses the continuation after success.

The wiring replaces the four delivery callbacks and preserves the other Better Auth settings. Enable the flows through native options: `emailAndPassword.enabled`, `emailVerification.sendOnSignUp` or `emailAndPassword.requireEmailVerification`, and `user.changeEmail.enabled`. Better Auth calls `onExistingUserSignUp` only with its generic duplicate-signup response enabled, such as with `requireEmailVerification`.

Auth emails reserve one delivery attempt per account id and message kind for one minute by default in PostgreSQL. Provide the application's PostgreSQL Layer (`SqlClient` and `Reactivity`) to the mount. Include `postgresMigration` from `@shivaedev/rate-limit/postgresMigration.ts` in the application's numbered migration loader before enabling `emails`. `window` accepts an Effect Duration input and remains the default for every kind. The optional `windows` map overrides that duration by `AuthEmail["_tag"]`; omitted kinds still use `window`, or one minute when it is absent. Different accounts and different kinds have separate windows; changing the destination address does not change the account key. Concurrent requests share the reservation, and another delivery is allowed at expiry. Suppressed requests return normally. A failed delivery keeps its reservation until expiry. The window uses database time and survives mount rebuilds and process restarts. Mounts sharing a database share the reservation, regardless of the `Store` supplied for request rate limits. It complements Better Auth's request rate limits. Delivery Effects use the same `BetterAuthHookError` and request runtime as database hooks.

### Sweep expired sessions in a worker

Better Auth removes an expired session when it is presented. Use `sweepExpiredSessions` from `@shivaedev/identity/server/better-auth/sweepExpiredSessions.ts` to remove expired rows that are never presented again. The Effect reads the application's `SqlClient`, deletes sessions whose `expiresAt` is at or before Effect's current time, and returns the number removed. It announces `sessionKeys.list` when it removes a session. It preserves live sessions and needs no Better Auth mount or auth pool. It assumes the default Better Auth PostgreSQL table and column mappings.

Register the Effect with a worker schedule, as the starter does at midnight UTC. SQL and result-decoding failures stay in the Effect's error channel.

### API

Import the module that defines the name; there is no package-root entry. Paths below follow `@shivaedev/identity/`.

| Module                                            | Names and purpose                                                                                                                                                                                                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `identity.ts`                                     | `RequestId`, `Identity`, `OptionalIdentity`, `SessionUser`, `SessionUserWithProviderAccounts`, `SessionUserSchema`: request-local services and the shared user schema.                                                                                                            |
| `middleware.ts`                                   | `RequestTracing`, `Authenticated`, `AuthenticatedUser`, `AuthenticatedUserWithProviderAccounts`, `MaybeAuthenticated`, `IdentityFailures`: native RPC middleware declarations and their shared failure schema.                                                                    |
| `server/providerFailure.ts`                       | `providerFailure(cause)`: log a redacted provider failure and fail with `AuthUnavailable`.                                                                                                                                                                                        |
| `permissionMiddleware.ts`                         | `permissionMiddleware`: native permission middleware declarations.                                                                                                                                                                                                                |
| `server/permissionLayer.ts`                       | `permissionLayer`: permission middleware Layers.                                                                                                                                                                                                                                  |
| `server/requireAccess.ts`                         | `requireAccess`: the request-time ownership check, built on `requirePermission`.                                                                                                                                                                                                  |
| `server/requirePermission.ts`                     | `requirePermission`: the request-time grant check over `SessionUser`, which permission middleware also runs.                                                                                                                                                                      |
| `server/adapters/permissionRoute.ts`              | `permissionRoute`: HTTP route guards.                                                                                                                                                                                                                                             |
| `server/session.ts`                               | `authenticatedLayer`, `maybeAuthenticatedLayer`, `authenticatedUserLayer`, `authenticatedUserWithProviderAccountsLayer`, `withSessionUser`, `resolveSession`: session middleware implementations and the identity boundary.                                                       |
| `server/trustedOrigins.ts`                        | `trustedOrigins({ allow, missing })`: an exact Origin allowlist.                                                                                                                                                                                                                  |
| `server/NativeOrigins.ts`                         | `NativeOrigins`: the validated, branded list of exact bundled-client origins that the mount puts on `SessionPolicy`.                                                                                                                                                              |
| `server/adapters/local.ts`                        | `localRpcGuard`, `loopbackOnly`, `sameOrigin`, `trustedProxyPeer`: loopback and proxy guards.                                                                                                                                                                                     |
| `server/trustedProxyRanges.ts`                    | `trustedProxyRanges(trustedProxy?)`: normalized proxy ranges.                                                                                                                                                                                                                     |
| `server/transportHeaders.ts`                      | `transportHeaders(rpcHeaders)`: the headers used for a transport-level decision.                                                                                                                                                                                                  |
| `server/tracing.ts`                               | `requestTracingLayer({ sensitive? })`: the `RequestTracing` implementation.                                                                                                                                                                                                       |
| `server/resolveChanges.ts`                        | `resolveChanges`: authorized change subscriptions for custom change handlers.                                                                                                                                                                                                     |
| `server/better-auth/define.ts`                    | `defineAuth({ options, roles?, defaultRole?, nativeOrigins? })`, `AuthDeclaration`: the one declaration of an application's Better Auth options, roles, default role and bundled-client origins.                                                                                  |
| `server/better-auth/mount.ts`                     | `betterAuthMount(declaration, { accountPreferences?, databaseHooks?, emails?, onPasswordReset?, preset?, roleSeed?, signIn? })`, returning `{ auth, profiles, routes, sessions, admitsUser, revokeUnadmitted }`: native auth routes, the session provider and the sign-in policy. |
| `server/better-auth/provisionAdmin.ts`            | `provisionAdmin(declaration, role)`: find or create the configured administrator and assign the role.                                                                                                                                                                             |
| `server/better-auth/adapters/database.ts`         | `betterAuthDatabase()`: Better Auth storage on the application PostgreSQL client.                                                                                                                                                                                                 |
| `server/better-auth/emails.ts`                    | `AuthEmail`, `BetterAuthEmails`: typed delivery messages, app routes and per-account delivery windows for the mount.                                                                                                                                                              |
| `server/better-auth/allowedAccounts.ts`           | `ProviderAccounts`, `AllowedAccounts`, `allowedAccounts`: provider-account list Schemas and the non-empty `AUTH_ALLOWED_ACCOUNTS` Config.                                                                                                                                         |
| `server/better-auth/adapters/accountRoleSeed.ts`  | `accountRoleSeed(declaration, role, accounts)`: grant a configured role at boot and sign-in through `assignRole`.                                                                                                                                                                 |
| `server/better-auth/adapters/signInGate.ts`       | `SignInPolicy`: the `accounts`, `rule` and `recheckInterval` of a sign-in policy.                                                                                                                                                                                                 |
| `server/better-auth/adapters/revokeUnadmitted.ts` | `RevokedSessions`: the `{ users, sessions }` counts of a revocation.                                                                                                                                                                                                              |
| `server/better-auth/userProfiles.ts`              | Public profile lookups for other users.                                                                                                                                                                                                                                           |
| `server/better-auth/sweepExpiredSessions.ts`      | `sweepExpiredSessions`: delete expired sessions through the application's SQL client and return the number removed.                                                                                                                                                               |
| `Account.ts`                                      | `Account`: the defined module whose `delete` command deletes the signed-in person's account after confirming their password.                                                                                                                                                      |
| `server/AccountDeletion.ts`                       | `AccountDeletion`: the port the account module's `delete` command calls.                                                                                                                                                                                                          |
| `server/better-auth/accountDeletion.ts`           | `accountDeletion(declaration, { handOver? })`, `AccountHandOver`: the Better Auth `AccountDeletion` Layer and the shape of the application's hand-over service.                                                                                                                   |
| `server/better-auth/accountData.ts`               | `accountData(declaration)`, returning `{ check, exportAccount, eraseOwnedRows }`: a person's account export, owned-row erasure and the coverage check, from the owned models the host reports.                                                                                    |
| `server/account-data/UncoveredUserColumns.ts`     | `UncoveredUserColumns`: the coverage failure naming each column that refers to a person without an owned model to cover it.                                                                                                                                                       |
| `server/account-data/OwnedModelsUncollected.ts`   | `OwnedModelsUncollected`: the failure of export, erase and check when no collector records the owned models.                                                                                                                                                                      |
| `server/account-data/OwnedTableCycle.ts`          | `OwnedTableCycle`: the erase failure naming owned tables whose `RESTRICT` or `NO ACTION` keys form a cycle.                                                                                                                                                                       |
| `server/better-auth/userReference.ts`             | `userReference`: the default auth user table and id column for application foreign keys.                                                                                                                                                                                          |
| `server/better-auth/testDatabase.ts`              | `authTestDatabase`: test-only identity/session readouts and faults for the default PostgreSQL auth schema.                                                                                                                                                                        |

### Install, setup and limits

Install `@shivaedev/identity` with `effect` as its peer. Everything outside `server/better-auth/` works with only `effect` installed. Better Auth mounts and test fixtures need the optional peer `better-auth` and the application’s PostgreSQL `SqlClient`; `sweepExpiredSessions` needs only the application's Effect SQL client. Browser code imports `identity.ts`, `middleware.ts`, `permissionMiddleware.ts` and the client contracts in `generated/`. The package's build writes `src/generated` and `dist/generated` before compiling, so the published archive holds them although the repository does not commit them.

- The package needs Node 24 or newer.
- Keep the auth provider's configuration, cookie settings and resource authorization in the application. The session provider that `betterAuthMount` returns reads the session and its provider accounts through the mount and returns a session result; it does not write provider refresh cookies into RPC responses.
- Without an `HttpServerRequest`, `transportHeaders` falls back to the supplied RPC headers. An application using another transport must decide what headers it can trust.
- When composing a native RPC server directly, add `RequestTracing` last on the group so it wraps authentication too; see the [native-server example](https://github.com/ShivaeDev/platform/blob/main/docs/framework/request-context.md#request-id-identity-and-logging). Middleware outside that tracing boundary is responsible for its own diagnostics.

The [framework request-context guide](https://github.com/ShivaeDev/platform/blob/main/docs/framework/request-context.md) explains the browser and native-client Origin choices.

### OAuth grants

`OauthGrants` from `@shivaedev/identity/server/oauthGrants.ts` is the environment service for a user's OAuth client consents. The Better Auth adapter supplies its Layer:

```ts
import { Effect } from "effect";
import { betterAuthOauthGrants } from "@shivaedev/identity/server/better-auth/adapters/oauthGrants.ts";
import { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";

const grants = betterAuthOauthGrants({ auth: mounted.auth, admitsUser: mounted.admitsUser });
const disconnect = Effect.gen(function* () {
	const grants = yield* OauthGrants;
	yield* grants.revokeClient(userId, clientId);
}).pipe(Effect.provide(grants));
```

`list(userId, { limit, offset })` returns a page of client IDs and consented scopes, ordered by consent ID. `revokeClient(userId, clientId)` and `revokeAllClients(userId)` delete matching consents, stored access tokens and refresh tokens together through Better Auth's transaction adapter. Applications authorize these operations. Storage failures fail with `AuthUnavailable`.

After a transport verifies a token, `resolveGrant(grantId, userId, clientId)` returns the current session user and the grant’s live scopes only when that exact consent belongs to the user and client, the user exists, is not banned and passes the mount’s current admission policy. The consent row’s ID is the grant identity; a new consent after revocation has a new ID. It returns `Option.none()` for a refused subject. Grant revocation refuses subsequent resolution; it does not revoke browser sessions. MCP uses this service after checking token signatures, issuer, audience, scope and the `grant_id` reference. It requires `mcp` in the live grant’s scopes on every request.

The optional `@better-auth/oauth-provider` peer is exposed through `server/better-auth/adapters/oauthProvider.ts` for provider configuration and discovery. Core identity modules require neither Better Auth nor its OAuth provider.
