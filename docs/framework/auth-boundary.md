# BetterAuth at the native RPC boundary

The native RPC stack resolves sessions through BetterAuth's own `auth.api.getSession`. The application mounts BetterAuth with `betterAuthMount` and spreads the mount's `sessions` into its `SessionPolicy`: Identity's session middleware calls the mount's provider and provides a small request-local Effect service to handlers. Domain repositories do not need to know how authentication sessions are stored, and an Effect SQL adapter for auth is not a prerequisite.

```ts
import { authenticatedLayer, maybeAuthenticatedLayer } from "@shivaedev/identity/server/session.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
```

Use these with the shared error classes described in [errors and request context](./request-context.md). For a handler that needs the user's id, name and email, or provider account IDs, follow [reading the signed-in user](../../packages/identity/README.md#reading-the-signed-in-user) and [provider account IDs](../../packages/identity/README.md#reading-provider-account-ids) in the identity README; applications use that profile instead of reading Better Auth's `user` or `account` tables.

## Request flow

```text
BetterAuth sign-up endpoint → signed session cookie
                                       ↓
native RPC HTTP request → trusted Origin check
                       → BetterAuth getSession(headers)
                       → request-local Identity { id }
                       → handler resource-ownership check
```

The Origin check and `getSession` read the headers of the HTTP request itself, taken from `HttpServerRequest`. They do not use the `headers` argument RpcServer passes to middleware, because that argument also contains header pairs from inside each RPC message and a cross-site page can set those freely. See [transport headers](./request-context.md#transport-headers-and-message-headers).

The provider owns cookie verification, session lookup and expiry. The middleware calls the provider on every RPC invocation and supplies `Identity` only around that invocation; it never captures a user's identity while constructing a shared Layer. A valid identity is not sufficient to access a different user's resource: that ownership check remains in the handler or domain service.

The mount wraps the provider's Promise API once, in its adapter. A missing or invalid session becomes the declared `Unauthorized` failure. Provider failures become a separate `AuthUnavailable` failure instead of silently treating an outage as a signed-out user. Neither failure serializes provider exception details to the client.

## Sign-in policy

An application that admits only some provider accounts passes a sign-in policy to `betterAuthMount` and takes its provider from `mounted.sessions`, which checks the policy on every session lookup; see [deciding who may sign in](../../packages/identity/README.md#decide-who-may-sign-in). The list of allowed accounts comes from Effect Config and the optional rule is an application Effect, such as an organization membership check through the provider.

```text
OAuth callback → validateUserInfo: provider account on the list and admitted by the rule?
              → session.create.before: a stored account still admitted?
native RPC request → mounted.sessions → getSession: still admitted?
                                                → no: delete the user's sessions, Unauthorized
```

Better Auth's hooks refuse a sign-in before it creates a user or session. A removal from the list takes effect on the user's next RPC request once the application reads the new Config value, which with environment variables means after a restart; a rule's answer is reused for the policy's `recheckInterval`, five minutes by default. `revokeUnadmitted` deletes the sessions of every user the current policy no longer admits, for example at startup.

## Application decisions

Immediate revocation is a property of database-backed sessions with Better Auth's cookie cache disabled, as in the starter; a cookie cache or secondary storage may delay when a revoked session stops working, and no test covers that delay.

The middleware reads the Origin policy the Better Auth mount carries, which Better Auth's own CSRF checks share, and its `missing` option requires a decision about missing headers; see [Origin policy](./request-context.md#origin-policy). Browser deployment still needs explicit credential and cookie settings, a CSRF review and CORS behavior where applicable. Native clients and server-to-server callers need a deliberate authentication policy; allowing a missing Origin unconditionally would erase the browser boundary.

The authenticated application shell supplies `SessionBoundary` with the auth owner's session and `recheck`. When that session changes or ends, the boundary replaces or disposes its registry and subtree, clearing cached query data and drafts; see [client lifetime](./client-lifecycle.md). The middleware resolves identity for a request; the auth owner decides when to end the UI session.
