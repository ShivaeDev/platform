# @shivaedev/errors

Shared expected failures and secret-safe failure reporting for Effect applications. Every layer of an application declares, returns and reads the same tagged error classes, and every boundary that reports a failure masks secrets the same way.

## Why you want this

An application that lets each feature invent its own "not found" or "name is taken" ends up with a dozen shapes for the same answer, and every client screen has to learn each one. A shared vocabulary means an RPC declares the failures it can return, the handler fails with one of them, and the client reads the same class back with its field and message intact.

```ts
import { rejectedField } from "@shivaedev/errors/rejectedField.ts";
import { Conflict } from "@shivaedev/errors/taxonomy.ts";

const field = rejectedField(new Conflict({ field: "name", message: "Name is taken" }));
```

`field` is `Option.some({ field: "name", message: "Name is taken" })`, ready to show beside the form input it names. The same modules run in the browser and on the server.

## Using it

### How to think about it

There are two kinds of failure. Expected failures are part of an operation's contract: the caller can act on them, so they carry a public message and travel to the client. Unexpected failures are defects and causes the caller cannot act on; they go to logs, traces and error reporters, and anything secret in them must be masked first. This package holds the vocabulary for the first kind and the masking policy for the second.

### Expected failures

`taxonomy.ts` exports `NotFound`, `Unauthorized`, `Forbidden`, `BadRequest`, `Conflict`, `PreconditionFailed`, `TooManyRequests`, `PayloadTooLarge`, `UnsupportedMediaType`, `AuthUnavailable`, `InternalServerError` and `ServiceUnavailable`. Each class is a Schema tagged error with a string `message`; `BadRequest` and `Conflict` also accept an optional string `field`. `TooManyRequests` accepts an optional string `key` and numeric `retryAt` (Unix epoch milliseconds), supplied by the rate-limit stores. Declare only the failures an operation can return:

```ts
import { Schema } from "effect";
import { Rpc } from "effect/rpc";
import { BadRequest, Conflict } from "@shivaedev/errors/taxonomy.ts";

export const Rename = Rpc.make("Rename", {
	error: Schema.Union([BadRequest, Conflict]),
	payload: { name: Schema.String },
	success: Schema.String,
});
```

A handler fails with `new Conflict({ field: "name", message: "Name is taken" })`, and native RPC JSON decodes the rejection back to the error instance with its field. `rejectedField(error)` reads either that instance or its tagged JSON. Any value with a string `_tag`, `field` and `message` qualifies, including an application's own tagged error; an untagged object, a missing field or a non-string field yields `Option.none()`.

Each class has an `is<Class>` guard in `taxonomy.ts`, such as `isConflict(value)`. Guards narrow actual instances, including errors decoded by the class schema; an object with the same `_tag` and fields does not qualify. Use them with `Effect.catchIf(isConflict, handler)` when matching a taxonomy failure by class.

The classes fall into two groups that clients present differently. `RequestRejection` (`NotFound`, `Unauthorized`, `Forbidden`, `BadRequest`, `Conflict`, `PreconditionFailed`, `TooManyRequests`, `PayloadTooLarge` and `UnsupportedMediaType`) refuses one request with a message written for the person, so `@shivaedev/react` shows that message by default. `ServerFailure` (`AuthUnavailable`, `InternalServerError` and `ServiceUnavailable`) means the server could not answer, so a client words it once for the whole application. `isRequestRejection(value)` and `isServerFailure(value)` narrow to each group. A third grouping cuts across them: a `TransientFailure` says the same request may succeed later unchanged, so a client may ask again on its own, and `isTransientFailure(value)` is the one place that decides it; every other failure stays until something changes. The error's class says so with a `get isTransient(): true` getter, which stays out of the error's JSON, as `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests` do, so it holds everywhere the error appears. An application marks its own class the same way when a second read can change the answer, such as an outside service the server could not reach:

```ts
export class ReportSyncing extends Schema.TaggedError<ReportSyncing>()("ReportSyncing", { message: Schema.String }) {
	get isTransient(): true {
		return true;
	}
}
```

### Mapping unexpected failures at the handler edge

A module built with `defineModule` gets this boundary around every handler from `@shivaedev/contract`, and the server's `appHost` puts it around every other handler it serves, so neither calls it. Use `rpcBoundary` in handlers served by another host, only at the handler edge and never inside services. Services keep their typed failures and defects so callers can handle them. At that edge, `rpcBoundary(schema, options)` keeps declared rejections and maps other failures and defects into one declared fallback. It leaves successful values and interruption intact:

```ts
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Conflict, InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { rpcBoundary } from "@shivaedev/errors/boundary.ts";

const Rejection = Schema.Union([Conflict, InternalServerError]);
const expose = rpcBoundary(Rejection, {
	unexpected: (message) => new InternalServerError({ message }),
});

const Api = RpcGroup.make(
	Rpc.make("Save", {
		error: Rejection,
		success: Schema.String,
	}),
);

export const Handlers = Api.toLayer({
	Save: () => storageSave.pipe(expose),
});
```

`storageSave` is the application's Effect. `unexpected` constructs a member of the declared schema from the public message. The public message is `Internal server error` unless the application words it in `BoundaryWording`, described under infrastructure failures. Before masking an unexpected failure, the boundary reports its diagnostic-redacted cause through Effect's registered `ErrorReporter`s at `Error` severity. Request tracing logs that masked failure at ERROR with its redacted stack, while declared rejections stay at INFO. The original Effect cause is kept on the server rejection's non-enumerable `cause`, so a server span can trace it. Keep `cause` out of the wire schema, as the taxonomy classes do. `ServiceUnavailable` describes a declared availability failure without implying a session-provider outage.

### Answering plain HTTP with problem details

RPC rejections travel as the classes themselves. A plain HTTP route, such as a webhook receiver or a host refusal, answers with an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) `application/problem+json` body built from the same classes:

```ts
import * as ProblemDetails from "effect/http/ProblemDetails";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { UnsupportedMediaType } from "@shivaedev/errors/taxonomy.ts";

const refused = ProblemDetails.toResponse(problemDetails(new UnsupportedMediaType({ message: "JSON only" })));
```

`refused` answers 415 with `{ "type": "about:blank", "status": 415, "title": "Unsupported Media Type", "detail": "JSON only" }`. Each class has its status: 404, 401, 403, 400, 409, 412, 429, 413 and 415 for the rejections, 503 for `AuthUnavailable` and `ServiceUnavailable`, and 500 for `InternalServerError`. The title is the status's standard phrase. A request rejection's message becomes `detail`, and the `field` of `BadRequest` and `Conflict` becomes a `field` member. A server failure's message is written for operators, so its problem carries no `detail`, and `TooManyRequests` never exposes its limiter `key`. `problemDetails` returns the plain problem and imports no server code, so it is safe in the browser; Effect's `ProblemDetails.toResponse` turns it into the response.

### Infrastructure failures

A failure that states `isRetryable`, as Effect's `SqlError` does, comes from infrastructure: no operation declares it, and the boundary answers it. `infrastructure.ts` exports `InfrastructureFailure`, which is such a failure or Schema's `SchemaError`, and `isRetryable(failure)`, which tells whether a failure states `isRetryable` as `true`. `SqlError` is retryable for connection loss, deadlocks, serialization failures, lock timeouts and statement timeouts; unique and constraint violations are not, and nothing turns them into `Conflict`: name the violation in the operation and fail with its declared rejection.

`rpcBoundary` applies this to failures the RPC does not declare. When the RPC's error schema holds `ServiceUnavailable`, a retryable failure answers it without an unexpected report, and the boundary logs an `RPC infrastructure failure` warning with the diagnostic-redacted cause so an operator still sees it; any other undeclared failure, retryable ones included when `ServiceUnavailable` is not declared, answers the unexpected rejection and is reported. A declared failure passes through unchanged, whether it states `isRetryable` or not.

That `ServiceUnavailable` carries the generic `The service is unavailable. Try again later.` unless the application words its outages in `BoundaryWording` from `BoundaryWording.ts`, a `Context.Reference` holding optional `message` and `unavailable` that defaults to neither. Every boundary reads it from its environment when it answers, so the application words its failures once and no boundary or call takes its own text: `unavailable` words the retryable failure's `ServiceUnavailable`, and `message` words the unexpected rejection. The wording is the application's own text, never the failure's, so the cause stays off the wire, and credential-shaped strings in it are redacted. A served application gets it from the server's `appModules(modules, { wording })`; a hand-written handler Layer provides it itself:

```ts
const Rejection = Schema.Union([Conflict, ServiceUnavailable, InternalServerError]);
const expose = rpcBoundary(Rejection, { unexpected: (message) => new InternalServerError({ message }) });
const wording = Layer.succeed(BoundaryWording, {
	message: "Notes hit an unexpected problem.",
	unavailable: "Notes couldn't save just now. Try again in a minute.",
});
```

Apply boundary options to an entire handler registration with `rpcBoundaryHandlers(group, options, handlers)`:

```ts
import { rpcBoundaryHandlers } from "@shivaedev/errors/rpcBoundaryHandlers.ts";

export const Handlers = Api.toLayer(
	rpcBoundaryHandlers(
		Api,
		{ unexpected: (message) => new InternalServerError({ message }) },
		{
			Save: () => storageSave,
		},
	),
);
```

The server's `appHost` applies `rpcBoundaryHandlers` to every handler it serves whose RPC can answer `InternalServerError`, with `unexpected` building that class. A handler served there needs the helper only for its types: wrapped, it may fail with a failure its RPC does not declare, such as a `SqlError`, and the boundary answers it. Applying it twice changes nothing, since the inner boundary only answers what its RPC declares. The group supplies payload, result and rejection types for each operation. Each handler keeps only its own declared rejections; a rejection declared by another operation is unexpected here. Every operation must declare the fallback returned by `unexpected`. Effect and Stream handlers share the mapping, including failures after a stream has delivered values; native `Rpc.Wrapper` options remain available. Handler service requirements pass through to the native handler Layer. Use this map inside an Effect passed to `toLayer` when handler construction needs services. Queue-backed streams and Deferred results use native handlers with an explicit boundary at their producer instead.

### Masking secrets in failures

`sensitive.ts` decides which names are secret. `isSensitiveKey(key)` matches credential-shaped names whatever their casing or separator, such as `sessionId`, `bearerToken`, `access_key_id` or `cardNumber`, and database diagnostic keys `db.user`, `db.user.name` and `db.connection_string`. A `SensitiveKey` is any `(key: string) => boolean`, so an application can widen the policy with its own names. `redactText(text, sensitive, maxLength?, key?)` masks credential-shaped text and `key=value` assignments inside a string, URL user information, query values and fragments, and cuts it at 2,048 characters by default; passing `Infinity` keeps complete public text. An assignment is a name followed by `=` or `:`, with or without quotes around the name, such as `password=hunter2`, `token: abc`, `'token'='abc'` or `{"apiKey":"abc"}`; its quoted or unquoted value is masked when the name is sensitive. Quotes escaped with backslashes count as quotes, up to three levels of escaping (`\"`, `\\\"` and `\\\\\\\"`), so JSON carried inside a JSON or log string, such as `{"error":"{\"access_token\":\"abc\"}"}`, has its value masked between the escaped quotes and nothing else, and a name right after a `\n`, `\r` or `\t` escape is read without the escape's letter; a quoted value whose name is not sensitive is read for the assignments written inside it. Credential-shaped text means a `Bearer` or `Basic` credential, the credential after any scheme in an `Authorization:` or `Proxy-Authorization:` header, a JWT, a token whose prefix and length name its family with no name in front (GitHub `ghp_`, `gho_`, `ghs_`, `ghu_`, `ghr_` and `github_pat_` tokens, Stripe `sk_live_`, `sk_test_`, `rk_live_` and `rk_test_` keys, AWS `AKIA` and `ASIA` access key ids, Slack `xoxb-`, `xoxp-`, `xoxa-` and `xoxs-` tokens), also right after a `\n`, `\r` or `\t` escape or a percent-encoded character such as `%3D`, and a `-----BEGIN … PRIVATE KEY-----` block through its matching footer, or through the end of the text when the footer is missing, as in a cut excerpt. One shape is read as prose instead: a name in matching quotes, escaped or not, a colon, then a word of letters followed on the same line by another word, so a schema diagnostic such as `"user.password": Cannot encode Redacted` keeps its sentence. A value that is quoted, contains a digit or symbol, is all capitals or ends its line is still masked, and an unquoted name always masks the word after it. The optional `key` supplies context for standalone URL components such as `url.query`. `redactUrl(value, key?)` from `sensitive.ts` applies just the URL rules, including nested JSON strings. Masked values become `REDACTED`, the string `<redacted>`.

`redactBrowserText(text, sensitive?)` from `redactBrowserText.ts` additionally masks single-quoted, double-quoted and backtick literals in browser diagnostics, including escaped quotes and multiline content, before applying the text policy. It preserves quote delimiters and text outside literals. Use it for browser messages and stacks that can quote user input; server-side `redactText` keeps its existing scope.

Schema diagnostics receive additional masking: `redactText` masks rejected values after `got` or `Expected …, actual …`, before URL masking and truncation. Expected types and schema paths remain readable. Structured redaction also masks the native Schema issue tree's reported `input` values, so those values do not reappear in error reports.

`redact.ts` applies that policy to structured values. `redact(value, sensitive?)` masks values under sensitive keys and credential text inside strings, summarises large collections and binary data, and stops cyclic payloads at a depth limit; use it for diagnostics. `redactRecord(values, sensitive?)` masks every top-level record entry without limiting the number of keys, while applying diagnostic limits within each value. `redactWire(value, sensitive?)` applies the same masking without summaries or truncation; use it for failure data sent to a client.

`redactCause.ts` applies it to Effect causes. `redactCause(cause, sensitive?)` rebuilds a cause with masked defects and keeps its typed failures, interruptions and annotations as they are, so the failure channel keeps its type. `redactDiagnosticCause(cause, sensitive?)` masks failures, defects and annotations for diagnostics, `redactDefect(defect, sensitive?)` masks one defect, and `redactingErrorReporter(reporter, sensitive?)` wraps an Effect error reporter so it only ever receives diagnostic-masked causes.

`schemaSensitiveKeys(group, extraKeys?)` from `schemaSensitiveKeys.ts` derives the key predicate from native RPC payload, success, stream element, error, stream error, defect and middleware error schemas. An RPC annotated with `GeneratedSuccess` from `GeneratedSuccess.ts` collects the names its success marks, such as the fields of a Schema class it imports, but leaves that success out of the mixed-visibility check below: a success generated from a TypeScript type restates its other fields without annotations, so none of them declares a name public. A defined module's operations carry it for every success their wire supplies. A streaming RPC's elements count the same way: their marked names join the RPC's policy, and they are not checked for mixed visibility. It includes nested sensitive annotations, Redacted schemas, encoded field names and additional application keys. The predicate’s `forRpc(tag)` method selects the schema-derived policy for one RPC; additional application keys apply to every RPC. The predicate’s `maskFailure(tag, reason)` method identifies whole error or defect roots that need masking. Its `redactFailure(tag, reason, value)` method masks encoded failure values within their schemas. The host applies this predicate to logs, error reports, RPC failure data and exported traces.

Use `yield* schemaSensitiveKeys(group, extraKeys)` to obtain the predicate. Each schema derives its encoded sensitive names independently. Masking a containing field does not independently mark its child names sensitive; native `OptionFromNullOr` encoding preserves those field scopes. Different RPC methods can use the same field name with different sensitivity. Within one RPC, diagnostics carry plain values without schema identity, so a sensitive name cannot also name a public field in its payload, success, failure or middleware schemas, including nested fields. The Effect fails once with `SensitiveFieldConflict` from `schemaFieldScope.ts`. Its `conflicts` array lists every conflicting field across the RPC group, with `field`, `publicSchema` and `sensitiveSchema` for each entry; repeated occurrences of the same name within one RPC produce one entry. The error message lists every entry and both schema paths. Rename one field or mark both sensitive. The application host fails its startup with this error, and `layerMemoryProtocol` from `@shivaedev/test-kits/contract/testing.ts` dies with it, so a spec that serves the group in memory reports the conflict without starting a host. Explicit application keys and built-in credential rules apply everywhere and do not create mixed visibility.

Mark a sensitive value once, on the server's data model. A field of a model that a repository is built on, annotated `sensitive: true` or declared with a Redacted schema, joins the application keys: the application host masks its name, and its encoded names, in every RPC's diagnostics and failures, so a log or defect that holds a stored row shows `<redacted>` for it while the row returned to its caller keeps the value. The worker host from `@shivaedev/server` masks the same names in its logs, error reports and exported traces. Data that no repository model describes, such as an aggregate read with raw SQL, gets its marks from the exported Schema class it is decoded with: a defined module's generated success imports that class, so its `sensitive: true` fields are masked in the diagnostics of every RPC whose success carries it. A name such a class marks is also masked in that RPC's failures sent to the browser, as a model's names are, so a rejection that must show the value to the person uses a different field name. A defined module's `$changes` RPC carries the success of every query in the module, so there a rejection of any query arrives with that field masked, even when the same rejection from a direct call of that query arrives whole. Values that only jobs handle or third parties produce are covered only by the built-in name rules and the application keys; list such names in `extraKeys`.

RPC failure masks preserve declared wire shapes: strings use `<redacted>`, numbers use `0`, booleans use `false`, arrays use empty arrays or masked required tuple elements, and objects retain required fields with masked values. Records use empty objects, optional fields may be omitted, schema literals remain the constants declared in the contract, and whole-value union masks choose a compatible constant alternative. Native tagged-error classes retain their declared classification, including when a failure accompanies an interruption.

When the generic mask does not decode through the sensitive schema, supply a public, constant `redactionMask` annotation. Its value is the encoded wire value, including for a transformed schema:

```ts
const PrivateAmount = Schema.Number.check(Schema.isGreaterThan(0)).annotate({
	sensitive: true,
	redactionMask: 1,
});
```

Policy definition with `yield* schemaSensitiveKeys(group)` validates masks. An incompatible generic or explicit value fails with `InvalidRedactionMask` from `wireMask.ts`; its `field` and `message` name the schema path and tell the caller to supply a mask. `appHost` performs this definition before listening. The constant replaces the sensitive input without inspecting it; callers must choose a non-secret value. Diagnostic masks still use `<redacted>` independently of wire shape.

The policy matches names and credential or URL shapes, not arbitrary values: it does not scan prose for personal data, so keep secrets out of free text and span names.

### Install and limits

Install `@shivaedev/errors` with `effect` as its peer. The package has no root entry; import the module that defines the name. Every module is browser-safe and depends only on `effect`.
