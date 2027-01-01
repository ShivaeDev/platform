# Without Better Auth or without the app host

For an app whose sessions come from somewhere else, or a server that does not start with `webHost`. The declarations in the modules stay the same.

## Read sessions from somewhere else

A session policy says where sessions come from and which websites may use them. Return it from `web` in place of the mount's:

```ts
import { Effect, Option } from "effect";
import type { SessionProvider } from "@shivaedev/identity/server/session.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { trustedOrigins } from "@shivaedev/identity/server/trustedOrigins.ts";

const provider: SessionProvider = {
	get: (headers) =>
		Effect.map(
			findSession(headers.cookie),
			Option.map((user) => ({ user })),
		),
};

const sessions = {
	origin: trustedOrigins({ allow: ["https://notes.example.com"], missing: "allow" }),
	provider,
	roles: AppAccess,
} satisfies SessionPolicy["Service"];
```

`findSession` is yours. It is asked for every request and again before each change that an open screen receives, so read what is true now. **When your store does not answer, fail with `AuthUnavailable`** from `@shivaedev/errors/taxonomy.ts`: `None` means that nobody is signed in, and signs people out.

## Serve the operations yourself

`webHost` adds what a server needs around your operations. A server that you build with Effect's `RpcServer` adds it itself:

```ts
import { Layer } from "effect";
import { RpcServer } from "effect/rpc";
import { RequestTracing } from "@shivaedev/identity/middleware.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/authenticatedUserLayer.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { requestTracingLayer } from "@shivaedev/identity/server/tracing.ts";

const served = RpcServer.layer(Notes.middleware(RequestTracing)).pipe(
	Layer.provide(Layer.mergeAll(noteHandlers, authenticatedUserLayer(), requestTracingLayer())),
	Layer.provide(Layer.succeed(SessionPolicy, sessions)),
);
```

- **Add `RequestTracing` last,** because the middleware that is added last runs first. Added earlier, it does not hide the secrets in what the sign-in check logs.
- **Each declaration has its layer.** `permissionMiddleware(PublishNotes)` needs `permissionLayer(PublishNotes)` from `@shivaedev/identity/server/permissionLayer.ts`, and `PublishNotes.any` one more.
- **A server on one computer** goes behind `localRpcGuard(effect)` from `@shivaedev/identity/server/adapters/local.ts`, which refuses other computers and foreign websites.

**Never decide by a header that your middleware is given.** A call can carry headers of its own in its body, and they win over the real ones, so any website could write `cookie` or `authorization` there. `resolveSession(headers, rpc)` from `@shivaedev/identity/server/session.ts` reads the real ones, checks the website and finds the session. For another header, ask `transportHeaders(headers)` from `@shivaedev/identity/server/transportHeaders.ts`.

A middleware of your own that starts with `resolveSession` leaves an open screen its access after a sign-out, until you also use `recheckEachUpdate` from `@shivaedev/identity/server/recheckEachUpdate.ts`.
