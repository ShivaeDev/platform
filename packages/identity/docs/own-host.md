# Without Better Auth or without the app host

For an app whose sessions come from somewhere else, or a server that does not start with `webHost`. The declarations in the modules stay the same.

## Read sessions from somewhere else

A session policy says where sessions come from and which websites may use them. Return it from `web` in place of the mount's:

```ts
import { Effect, Option } from "effect";
import type { SessionProvider, UserSessionShape } from "@shivaedev/identity/server/session.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { trustedOrigins } from "@shivaedev/identity/server/trustedOrigins.ts";

const provider: SessionProvider<UserSessionShape> = {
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

`findSession` is yours and answers with `id`, `name`, `email` and `emailVerified`, and with `role` when you pass `roles`. It is asked for every request and again before each change that an open screen receives, so read what is true now. When your store does not answer, fail with `AuthUnavailable` from `@shivaedev/errors/taxonomy.ts`: `None` means that nobody is signed in, and signs people out.

## Know the caller in a route of your own

`withSessionUser` gives an HTTP route the same caller as an operation has. The second argument is the name in the log. For a route that visitors may use too, `withOptionalIdentity` gives `OptionalIdentity` instead, which is `None` for them:

```ts
import { Effect } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";
import * as ProblemDetails from "effect/http/ProblemDetails";

export const greetingRoute = HttpRouter.use((router) =>
	router.add(
		"GET",
		"/greeting",
		Effect.gen(function* () {
			const { headers } = yield* HttpServerRequest.HttpServerRequest;
			return yield* Effect.map(SessionUser, ({ name }) => HttpServerResponse.text(`Hello ${name}`)).pipe(withSessionUser(headers, "greeting"));
		}).pipe(Effect.catch((failure) => Effect.succeed(ProblemDetails.toResponse(problemDetails(failure))))),
	),
);
```

## Serve the operations yourself

`webHost` adds what a server needs around your operations. A server that you build with Effect's `RpcServer` adds it itself, with the logging last:

```ts
import { Layer } from "effect";
import { RpcServer } from "effect/rpc";
import { RequestTracing } from "@shivaedev/identity/middleware.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import { requestTracingLayer } from "@shivaedev/identity/server/tracing.ts";

const served = RpcServer.layer(Notes.middleware(RequestTracing)).pipe(
	Layer.provide(Layer.mergeAll(noteHandlers, authenticatedUserLayer(), requestTracingLayer())),
	Layer.provide(Layer.succeed(SessionPolicy, sessions)),
);
```

- **`RequestTracing` comes last,** because the middleware that is added last runs first. Then it also hides secrets in what the sign-in check logs. What fails outside it is logged as it is; put `redactingErrorReporter` from `@shivaedev/errors/redactCause.ts` around a reporter of your own.
- **`authenticatedUserLayer`** answers for `AuthenticatedUser`, and the other declarations have their own beside it. `permissionMiddleware(PublishNotes)` needs `permissionLayer(PublishNotes)` from `@shivaedev/identity/server/permissionLayer.ts`, and `PublishNotes.any` one more.
- **A server on one computer** goes behind `localRpcGuard(effect)` from `@shivaedev/identity/server/adapters/local.ts`. It refuses other computers and foreign websites.

**Never decide by a header that your middleware is given.** A call can carry headers of its own in its body, and they win over the real ones. Any website could write `cookie` or `authorization` there. Ask for the headers of the request itself:

```ts
import { transportHeaders } from "@shivaedev/identity/server/transportHeaders.ts";

const real = yield* transportHeaders(headers);
```

`resolveSession(headers, rpc)` from `@shivaedev/identity/server/session.ts` does so, checks the website and finds the session. A middleware of your own that starts there needs nothing else, except that an open screen keeps its access until you also use `recheckEachUpdate` from `@shivaedev/identity/server/recheckEachUpdate.ts`.
