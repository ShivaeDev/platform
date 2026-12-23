# Errors and request context for native RPC

Applications tend to carry their own copies of the same error classes, request id reference, optional identity service and request logging. `@shivaedev/errors` provides the shared errors and redaction; `@shivaedev/identity` provides request context for native Effect RPC. The [errors README](../../packages/errors/README.md) and [identity README](../../packages/identity/README.md) teach the API; this guide explains the decisions behind it.

## Where the modules run

`@shivaedev/errors/*.ts` and the `identity.ts`, `middleware.ts` and `permissionMiddleware.ts` modules of `@shivaedev/identity` run in the browser and on the server: Schema error classes, `rejectedField`, the redaction policy, `RequestId`, `Identity`, `OptionalIdentity` and the middleware tags an `RpcGroup` declares. The middleware tags live there because the shared `RpcGroup` declaration names them and the client imports that declaration. `@shivaedev/identity/server/**/*.ts` holds the server Layers: session middleware, Better Auth sessions, Origin policy and request tracing; `@shivaedev/server` adds the redacting tracer. Quality's `errors-stay-browser-safe`, `contract-never-imports-server` and `identity-client-stays-browser-safe` import fences keep the shared modules browser-safe.

## Errors

`NotFound`, `Unauthorized`, `Forbidden`, `BadRequest`, `Conflict`, `PreconditionFailed`, `TooManyRequests`, `PayloadTooLarge`, `UnsupportedMediaType`, `AuthUnavailable`, `InternalServerError` and `ServiceUnavailable` in `@shivaedev/errors/taxonomy.ts` are `Schema.TaggedError` classes. Use them directly as native RPC error schemas or as contract rejections. Outside RPC, `problemDetails(failure)` from `@shivaedev/errors/problemDetails.ts` turns one into an RFC 9457 problem for Effect's `ProblemDetails.toResponse`; only a request rejection carries its message to the caller as `detail`. `AuthUnavailable` tells a provider outage apart from a signed-out user. The message is for diagnostics and a fallback display; applications choose their own wording per tag.

`rejectedField` is the canonical definition of a field rejection: a value with a string `_tag`, a string `field` and a string `message`, as an instance or as encoded JSON. An untagged `{ field, message }` is not one, so a defect or an arbitrary thrown object with those keys is never shown as a field message. Code that maps rejections to form fields starts from this check and keeps only fields the form has.

An unexpected failure never reaches the client with its own text. The host's one boundary around every served handler and live subscription, whether a defined module's or a hand-written contract's, answers a retryable infrastructure failure with `ServiceUnavailable` and anything else undeclared with `InternalServerError`, and reports the original cause. The application words both answers once with `appModules(modules, { wording: { message, unavailable } })`, or, served without `appModules`, by providing `Layer.succeed(BoundaryWording, { message, unavailable })` into its handlers with `Layer.provide`, since a wording merged beside them is never read; the boundaries read it from `BoundaryWording`. A hand-written handler built with the server's `rpcHandlers` may leave any failure, a `SqlError` included, to that boundary. An RPC whose error schema cannot carry `InternalServerError` cannot encode that answer, so its client receives the RPC server's encode failure, which carries none of the original, and request tracing logs the original redacted.

## Request id, identity and logging

`webHost` adds `RequestTracing` outermost on a server-side copy of every served group, so shared contracts do not declare it. When you build a native RPC server directly, declare `RequestTracing` yourself and add it last: the middleware added last runs outermost, so tracing also annotates logs written by the auth middleware and redacts defects raised there.

```ts
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

const Account = RpcGroup.make(/* ... */).middleware(Authenticated).middleware(RequestTracing);

const mounted = yield* betterAuthMount(AppAuth, { origin: { allow: [appOrigin], missing: "reject" } });
const Middleware = Layer.mergeAll(authenticatedLayer(), requestTracingLayer()).pipe(Layer.provide(Layer.succeed(SessionPolicy, mounted.sessions)));
```

The request id is for correlation only; a caller can choose it. Tracing logs declared failures at Info and defects at Error, with the payload in redacted form, and never logs headers or the raw `Cause`. It also replaces each defect in the request's `Cause` with its redacted form, so the client, the server span and every `ErrorReporter` see the same redacted defect. Defects raised outside the tracing boundary, including RPCs that omit tracing on a hand-built server, stay unredacted; for causes reported outside RPC, wrap the reporter with `redactingErrorReporter`.

Redaction masks common credential shapes in strings (Bearer and Basic credentials, JWTs, URL passwords, sensitive `key=value` text). A secret interpolated into a message in any other form is kept, so messages still must not carry secrets.

`Authenticated` gives handlers `Identity` and fails with `Unauthorized`, `AuthUnavailable` or `Forbidden`. `MaybeAuthenticated` gives `OptionalIdentity`; a provider failure is `AuthUnavailable` in both, never treated as anonymous. An application that needs more than an id, such as a role, calls `resolveSession(headers, rpc)` inside its own `RpcMiddleware`, which runs the same Origin check and provider lookup.

## Services that need the caller

The caller is an ambient service for the request, never an argument. Handlers and service operations that need who asked yield `SessionUser`, `Identity`, `OptionalIdentity` or `Subject`; an operation never takes the acting user's id. A target id, such as the account an administrator acts on, is an ordinary argument. A service whose operations yield the caller lists it in `requires`, so its Layer can only be built where the middleware has provided the caller: per request, never once for the host. The one global service that learns the caller per call is a delegation rule: the subject guard sets `CurrentViewer`, a reference, to the actor around each question it asks the rule, before the request services exist.

## Transport headers and message headers

The `headers` that native RpcServer passes to middleware are not the HTTP request headers. For HTTP and WebSocket transports, RpcServer appends the headers carried inside each RPC message to the transport headers, and the message values win. A browser page on any site can send a `text/plain` POST, which needs no CORS preflight, whose body sets `origin`, `cookie` or `authorization` in a message while the browser attaches the victim's cookie to the request itself. Any security decision made from those merged headers can be forged.

`resolveSession`, and therefore `authenticatedLayer` and `maybeAuthenticatedLayer`, ignore message headers. They read the `HttpServerRequest` that RpcServer runs each request with: the POST for HTTP and the upgrade request for WebSocket. Both the Origin policy and the session provider see only those headers. When there is no `HttpServerRequest`, as with `RpcTest`, workers or a raw socket server, the RPC headers are used, because there are no transport headers to prefer and no browser attaches ambient credentials.

The declared subject is the one exception, and it is not a credential: identity's subject guard reads `x-platform-subject` from the merged headers, so a call's message names the account it acts on and the transport's value is the fallback. The guard then authorizes that account against the session it resolved from the transport, before the handler and again before each update of a live query, so naming an account grants nothing. For `delegatedSubject`, the authorization is the application's rule, asked per call with whether the RPC reads or writes.

An application-owned middleware that reads any header for a security decision calls `transportHeaders(headers)` from `@shivaedev/identity/server/transportHeaders.ts` instead of using `headers` directly. The request id is still read from the RPC headers, so a client can set it per call.

## Origin policy

A policy is a function of `{ origin: Option<string>, rpc, headers }`. `betterAuthMount` builds it from the `{ allow, missing, sameOrigin? }` options you pass as `origin`, which is also where Better Auth reads the browser origins it trusts; without them the mount admits the configured public origin and requests without an Origin, or in development the host's own loopback authority. `allow` matches origins exactly, and `missing` makes you decide what happens when the header is missing. The literal `Origin: null` is a present value; it only passes if you list it.

The Origin check is CSRF protection for cookie sessions. Browsers send `Origin` on the POST requests native RPC uses over HTTP. The choices:

- `missing: "reject"` works for browser-only applications. It rejects server-to-server callers and native HTTP stacks that omit the header.
- Capacitor WebViews send their own origin (`capacitor://localhost` on iOS, `https://localhost` on Android by default). Name it once in the auth declaration's `nativeOrigins`; the mount's `sessions` carries it into the session policy, which admits it at the session origin check and through the host's earlier transport guard. Use the WebView's own fetch so NDJSON updates arrive incrementally and abort releases server work.
- `missing: "allow"` accepts those clients. It also accepts any other request without an Origin header, including requests from software that strips it. Accept it only with another control in place: SameSite cookies, a custom header that a browser cannot send cross-site without a preflight, or bearer tokens instead of cookies.
- A custom policy can make a narrower choice, for example allowing a missing Origin only for particular RPCs, or only when a header the client sets is present.

The Origin check runs before the provider lookup. A rejected request fails with `Forbidden` whether or not it carries a session.

## Bundled native bearer sessions

A Capacitor or similar WebView loads its page from the app bundle, so same-site host cookies cannot be its session transport. Opt in by naming the bundle origins once in the auth declaration: `defineAuth({ nativeOrigins: ["capacitor://localhost", "https://localhost"], options })`. The mount then installs Better Auth's `bearer({ requireSignature: true })` plugin and adds those origins to Better Auth's trusted origins, beside the browser origins of the mount's `origin` policy; a declaration without them remains cookie-only. Provide `mounted.sessions` as the `SessionPolicy`; it carries the origins to the session check and the host. Keep the mount's provider, including when no sign-in policy is configured: it chooses between the cookie and the bearer credential.

The native client signs in through the existing auth routes using `credentials: "omit"`, reads its signed credential from `set-auth-token`, and sends `Authorization: Bearer <signed credential>` on subsequent auth and RPC requests, still omitting cookies. Store the credential in OS-backed secure storage, never web storage (localStorage, sessionStorage or IndexedDB). Browser responses retain HttpOnly cookies and omit both the token header and JSON token fields. Only listed bundled Origins can receive the signed credential header; do not list browser origins in `nativeOrigins`.

For same-origin browser requests and callers without an Origin, the session cookie wins whenever it is present. A bearer header cannot upgrade that cookie's account, substitute for a revoked cookie or combine accounts. Without a session cookie, Better Auth verifies the bearer signature and stored session. Platform resolves the same `Identity`, profile and role context, and maps missing, invalid, unsigned, expired and revoked bearer sessions to the existing `Unauthorized` failure. Provider outages remain `AuthUnavailable`; credential-shaped logs and exported traces are redacted.

Sign-out revokes the bearer session. A successful native sign-in that carries the previous bearer revokes that previous session as well. An open live query looks its session up again with its original headers before each update, so after revocation it ends with `Unauthorized` instead of adopting a replacement identity.

The host reads the same list from `SessionPolicy`, so `webHost` takes no origin option of its own.

`nativeOrigins` admits only those exact origins on RPC, the RPC socket upgrade and the host's browser error and trace routes; wildcards, patterns and non-origin URLs fail the mount at startup. On `/api/auth/*` the same holds for a request that carries a cookie or an `Authorization` header other than Basic. A request there without either, such as an OAuth client's registration, goes to Better Auth from any origin. The host answers their CORS on everything it serves: it answers their preflights, echoes the origin with `Vary: Origin`, allows the headers the preflight asks for and `GET`, `HEAD`, `PUT`, `PATCH`, `POST` and `DELETE`, and exposes `set-auth-token`. It never sends `Access-Control-Allow-Credentials`. Every native request loses its cookies before the route runs: only its signed bearer session can authenticate it. This prevents an allowed origin from opening a cookie CSRF path. A cookie-only native request is anonymous and protected RPCs reject it. App authorization stays application-owned.

Omitting `nativeOrigins` retains the existing transport policy. Declaring them retains trusted-proxy peer and forwarded-authority checks, NDJSON content-type enforcement, bounded bodies, transport-only identity, redaction and session authorization. Native HTTP calls without an Origin can use the existing guard with an explicitly permissive session origin policy. The [identity README](../../packages/identity/docs/other-origins.md#a-phone-shell-that-you-built-yourself) shows the complete host composition.

## Limits

- The request id is not written to response headers; RPC middleware cannot set them. Clients correlate through their own trace span, which the RPC protocol propagates.
- An RPC call never renews a session, because its response cannot carry the new cookie. The session check of the app does, through the auth route: when the page or the installed app opens and when the person comes back to it. Better Auth renews a session that is older than `updateAge`, one day by default.
- Declared failures log at Info. Alerting on particular tags is the application's decision.
