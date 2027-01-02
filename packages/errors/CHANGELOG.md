# Changelog

## 0.26.6 - 2027-01-02

### Changed

- Release with updated workspace dependencies.

## 0.26.5 - 2027-01-01

### Changed

- A host with many operations and sensitive names works out faster what its logs mask.

## 0.26.4 - 2027-01-01

### Fixed

- The log and a failing story no longer mask the word `key` when Effect UI asks for the one that a repeated part is missing.

## 0.26.3 - 2026-12-31

### Fixed

- The address of a failed request shows a code of capital letters as `:id`, such as an invitation in `/join/KQWERTYU`.

## 0.26.2 - 2026-12-31

### Fixed

- Logs and error reports now hide the secret in texts such as `Invalid bearer token: abc` and `Basic password=abc`, where the word after the scheme names it. The word was hidden in its place.
- A page's error report hides a named secret also when an odd quote stands before it.

## 0.26.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.26.0 - 2026-12-31

### Breaking

- Replace `problemDetails` with `problemResponse`, which answers the request itself. Change `ProblemDetails.toResponse(problemDetails(failure))` to `problemResponse(failure)`, import it from `@shivaedev/errors/problemResponse.ts` and drop the import of `effect/http/ProblemDetails`.

## 0.25.2 - 2026-12-25

### Changed

- The README says that the person reads the `message` of a `ServiceUnavailable` or `AuthUnavailable` that you raise. It said the opposite.

### Fixed

- A sensitive field called `name` no longer masks the name of an error or the functions, files and lines of its stack in logs and on the Errors page. The message stays masked.

## 0.25.1 - 2026-12-24

### Fixed

- Recording a trace no longer checks each attribute name against every operation of the app, one after the other. A request that writes a lot is answered faster, most of all under `pnpm dev`, where each span is recorded.

## 0.25.0 - 2026-12-24

### Added

- `InternalServerError` carries the `requestId` under which the server logged the failure.

## 0.24.0 - 2026-12-23

### Breaking

- `isConflict`, `isPreconditionFailed`, `isTooManyRequests`, `isPayloadTooLarge` and `isUnsupportedMediaType` are gone. Write `Effect.catchTag("Conflict", …)` in an Effect, or `error instanceof Conflict` in plain code.

## 0.23.1 - 2026-12-23

### Changed

- `schemaSensitiveKeys` scans the schemas of an operation once per process, so the stories of an app that build many hosts run faster.
- the check for fields that are secret in one place and public in another leaves no traces. An app wrote one for each of its operations at every start.

## 0.23.0 - 2026-12-22

### Changed

- The value after a secret name in a text is found by one rule, so `"user.password": Cannot encode` now loses the word after the colon, and a token is masked wherever its prefix stands. The name of a script before a colon, as `token.ts:1:2` in a stack frame, stays readable.

### Fixed

- `redactBrowserText` and `redactText` read a text once, however many quotes or PostgreSQL phrases it holds. Before, a crafted browser error report of 16 KB kept the server's thread busy for about a quarter of a second. A quote that nothing closes is now masked to the end of the text.
- A message with a `?` or a `#`, such as "Order #42 is already paid.", reaches the browser, the log and the error report whole. Masking took each of them for the start of a web address and hid the text after it. It now masks the query, the fragment and the sign-in part of an address only, up to the next space or double quote, so a value in an address with a bare space in it is masked up to that space.

### Breaking

- `isIdentifierSegment` is no longer exported. Use `maskedPath`.

## 0.22.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.22.0 - 2026-12-21

### Added

- `maskedPath` and `maskedAddress` from `maskedPath.ts` show each identifier segment of an address path as `:id`, or a matched route instead of the path; `isIdentifierSegment` tells such a segment, and `replaceWhole` replaces only whole occurrences of a path or segment. A `SensitiveKey` may carry a `maskText` function, added with `withTextMask`, which `redactText` applies to every text it redacts.

### Fixed

- `redactText` masks the values PostgreSQL quotes in its errors, including ones with quotes and line breaks of their own: an input it cannot read as a type, a number out of range, an impossible date, a malformed array literal and a value that does not fit a date pattern.

## 0.21.1 - 2026-12-13

### Fixed

- Redaction no longer throws on an error whose message, name or stack is missing, such as Effect's `Cause.NoSuchElementError` created without a message. An RPC that fails with one now answers `InternalServerError` and reports the failure.

## 0.21.0 - 2026-12-09

### Added

- `backoff(first, maximum)` from `backoff.ts` is the schedule for asking again after a transient failure. Each wait doubles from `first` until it reaches `maximum`, and every wait, including the waits at `maximum`, lasts between four fifths and six fifths of its delay.

## 0.20.0 - 2026-12-08

### Breaking

- `rpcBoundaryHandlers` from `rpcBoundaryHandlers.ts` is removed, and `rpcBoundary` moves from `boundary.ts` to `rpcBoundary.ts`, loses its `RpcBoundaryOptions` and `unexpected` option, and becomes internal to the server's host and MCP's `toolHandlers`. The server's `appHost` applies one boundary to every handler it serves, and it answers in the application's `BoundaryWording`. Migrate by deleting every `rpcBoundary(...)` and `rpcBoundaryHandlers(group, options, handlers)` wrapping and passing the handlers to the server's `rpcHandlers(group, handlers)` in place of `toLayer`, returning a plain object instead of `group.of(...)` wherever a handler leaves a failure undeclared, as the Work Fleet's `operations.ts` does with `.of`; a handler declares the failures its caller should see and leaves every other failure in its error channel, never ending it with `Effect.orDie`: the host answers an undeclared retryable failure, such as a `SqlError` for a lost connection, with `ServiceUnavailable` and any other with `InternalServerError`. Meander's live handlers (`cms/src/server/live/handlers.ts`, five wrappings), the Work Board's RPC handlers (`packages/work-board/src/server/rpc/handlers.ts`) and the Work Fleet's operations (`packages/work-fleet/src/operations.ts`) drop their wrapping this way. The Work Fleet's `unexpected: ServiceUnavailable` with `The integration is unavailable; inspect runtime diagnostics` becomes its `BoundaryWording`: `{ unavailable: "The integration is unavailable; inspect runtime diagnostics" }`, given to `appModules`' `wording`, or, when it serves through `appHost` or `hostRpcRoutes` without `appModules`, provided into its handlers as `handlers.pipe(Layer.provide(Layer.succeed(BoundaryWording, ...)))`, because the boundary reads the wording from the handlers' own context and ignores one merged beside them. An unexpected failure that is not retryable now answers `InternalServerError` in its `message` wording.
- `BoundaryWording`'s default holds both wordings, `message` as `UNEXPECTED_WORDING`, `Something went wrong. Try again.`, and `unavailable` as `UNAVAILABLE_WORDING`, `The service is unavailable. Try again later.`; an application that words only one keeps the other's default. The default `message` was `Internal server error`, so an `InternalServerError` the host answers without the application's own wording now reads `Something went wrong. Try again.` instead of `Internal server error`. Migrate any test or client copy that matched the old text, such as the Work Board's `liveOutcomes.ts` and `viewFailures.dom.spec.tsx`, which match `Internal server error`, or give the application its own `wording.message`.

## 0.19.0 - 2026-12-08

### Added

- `redactingLogger(logger, sensitiveFor?)` in `adapters/redactingLogger.ts` wraps an Effect logger so it receives masked messages, causes and log annotations. The application host and job workers now both log through it.

## 0.18.0 - 2026-12-08

### Added

- `isRetryable(failure)` from `infrastructure.ts` tells whether a failure states `isRetryable` as `true`.
- an error class marks itself transient with a `get isTransient(): true` getter, as `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests` now do, and `isTransientFailure(value)` reads that mark, so an application's own rejection that a second read can change is transient everywhere it appears.

### Breaking

- word outages in `BoundaryWording`. `rpcBoundary` and `rpcBoundaryHandlers` no longer take `unavailable` or `message`, and `infrastructureRejection` is gone, so the boundary alone builds the `ServiceUnavailable` for a retryable failure. Every boundary reads both texts from `BoundaryWording` in its environment when it answers, so an application words its failures once. Code that called `infrastructureRejection` to test a failure calls `isRetryable(failure)` instead. Migrate the wording by moving the texts to `appModules(modules, { wording: { message, unavailable } })`, or, for a hand-written handler Layer, by providing `Layer.succeed(BoundaryWording, { message, unavailable })` to it.
- `TransientFailure` is the interface `{ readonly isTransient: true }` instead of the union of `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests`, and `isTransientFailure` accepts any value carrying that mark instead of instances of those three classes. To make an application's rejection transient, mark the error class instead of listing its tag: `class ReportSyncing extends Schema.TaggedError<ReportSyncing>()("ReportSyncing", { message: Schema.String }) { get isTransient(): true { return true; } }`.

## 0.17.0 - 2026-12-07

### Added

- `BoundaryWording` in `BoundaryWording.ts`, a `Context.Reference` holding optional `message` and `unavailable`, through which a host words the boundaries it builds for an application.
- `problemDetails(failure)` from `problemDetails.ts` turns a taxonomy failure into an RFC 9457 problem for Effect's `ProblemDetails.toResponse`, with the class's status, the status's standard title, a request rejection's message as `detail` and its `field`. A server failure's message and a rate limit's `key` stay out of the problem.
- `PayloadTooLarge` (413) and `UnsupportedMediaType` (415) join the taxonomy as request rejections, with `isPayloadTooLarge` and `isUnsupportedMediaType` guards.
- `TransientFailure` and `isTransientFailure` in `taxonomy.ts` mark `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests` as failures that the same request may outlive, so a client may ask again on its own.

### Breaking

- `RequestRejection` now includes `PayloadTooLarge` and `UnsupportedMediaType`. An exhaustive match over its tags needs cases for both.

## 0.16.0 - 2026-12-07

### Added

- `rpcBoundary` and `rpcBoundaryHandlers` accept an `unavailable` message: the `ServiceUnavailable` that answers an undeclared retryable failure, such as a `SqlError` from a lock timeout or a lost connection, carries that application text instead of `The service is unavailable. Try again later.`, with credential-shaped strings redacted and the failure kept off the wire. `message` still words only the unexpected rejection, so an application that relied on it for storage outages before 0.12 moves that text to `unavailable`.
- `infrastructureRejection(failure, message?)` takes the message its `ServiceUnavailable` carries.

## 0.15.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.15.0 - 2026-11-21

### Added

- `schemaSensitiveKeys` collects the names that a `GeneratedSuccess` RPC's success marks, such as the fields of an exported Schema class a generated wire imports, while still leaving that success out of the mixed-visibility check. A raw read decoded with such a class is masked in that RPC's logs, logged defects and traces, and in its module's live updates.

### Fixed

- `schemaSensitiveKeys` walks the elements a streaming RPC delivers, so a field they mark sensitive, such as a query's success inside a `$changes` update, is masked in that RPC's diagnostics and failures. Before, no streaming RPC, hand-written ones included, masked the marked fields of what it streams. The elements are not checked for mixed visibility, so no group that registered before is refused.
- a Schema class held under `Schema.mutableKey` or another key modifier no longer makes its unmarked fields sensitive, so `{ latest: Schema.mutableKey(Reading) }` masks only the fields `Reading` marks.

### Breaking

- a name that an exported Schema class marks in a `GeneratedSuccess` RPC's success is now masked in that RPC's failures sent to the browser, as a model's names are. An application whose RPC returns such a class and whose declared rejection carries a field of the same name now receives that field masked after upgrading, without a code change: `0` for a number, `<redacted>` for a string, `false` for a boolean, and the other shapes as the README's failure-mask paragraph states them. A defined module's `$changes` carries every query's success, so through a module's live updates every query's rejections lose that field. To migrate, rename the rejection's field when the person must see its value.

## 0.14.1 - 2026-11-20

### Fixed

- `redactText` masks GitHub, Stripe, AWS access key id and Slack tokens recognised by their prefix and length when no name stands in front of them, also right after a `\n`, `\r` or `\t` escape or a percent-encoded character.
- `redactText` reads a name right after a literal `\n`, `\r` or `\t` escape, so `\npin=1234` or `\tsession=\"a b\"` inside escaped text has its value masked.

## 0.14.0 - 2026-11-20

### Added

- `RequestRejection` and `ServerFailure` group the taxonomy classes, with the `isRequestRejection` and `isServerFailure` guards.

### Fixed

- `redactText` masks the value of a sensitive name written in backslash-escaped quotes, up to three levels deep, so `{"error":"{\"access_token\":\"abc\"}"}` and a log line holding `\"password\":\"hunter2\"` read `<redacted>` between the escaped quotes; before, the secret stayed. An escaped quoted path followed by prose, such as `\"user.password\": Cannot encode Redacted`, stays readable as its unescaped form does.
- `redactText` reads a quoted value whose name is not sensitive for the assignments inside it, so `message: "password: hunter2"` and `"error_description":"client_secret: abc is invalid"` mask the secret; before, the whole quoted value was skipped unless it held `=`.
- `redactText` masks the credential after any scheme in an `Authorization:` or `Proxy-Authorization:` header, such as `Authorization: token …` or `Digest …`; before, only `Bearer` and `Basic` credentials were masked and the credential after another scheme stayed.
- `redactText` masks a `-----BEGIN … PRIVATE KEY-----` block without its matching footer through the end of the text, as in a cut excerpt, and scans many such headers in linear time; before, an unterminated block stayed readable and thousands of headers took seconds.

## 0.13.1 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

### Fixed

- `redactText` no longer masks the first word of a sentence that follows a quoted sensitive name, so a diagnostic such as `"user.password": Cannot encode Redacted` stays readable. A name in matching quotes, a colon and a letters-only word followed on the same line by another word is read as prose; a quoted, numeric, symbol-bearing or line-ending value, an `=` assignment and an unquoted name are masked as before.
- `redactText` masks the value of a name wrapped in two kinds of quotes, such as `"'token'": "abc"`, which it previously left in place.
- `redactText` and `redactUrl` scan long runs of name characters, chained `=` assignments and lines with many schema expectations in linear time; such input previously took quadratic time, tens of seconds for a few hundred kilobytes.

## 0.13.0 - 2026-11-19

### Added

- `GeneratedSuccess` from `@shivaedev/errors/GeneratedSuccess.ts`; `schemaSensitiveKeys` leaves the success of an RPC with this annotation out of its sensitive names and its mixed-visibility check.

## 0.12.0 - 2026-11-11

### Added

- `infrastructure.ts` exports `InfrastructureFailure`, a failure that states `isRetryable` or Schema's `SchemaError`, and `infrastructureRejection(failure)`, which turns a failure whose `isRetryable` is `true` into `ServiceUnavailable` with the failure as its cause and returns `undefined` for any other value.

### Changed

- `rpcBoundary` answers an undeclared failure whose `isRetryable` is `true`, such as a `SqlError` from a lock timeout or a lost connection, with `ServiceUnavailable` when the RPC declares `ServiceUnavailable`. It logs an `RPC infrastructure failure` warning with the redacted cause instead of an unexpected report. Other undeclared failures still answer the unexpected rejection and are reported; declared failures pass through unchanged. An operation that declares `ServiceUnavailable` no longer needs its own `SqlError` mapping for retryable failures.

## 0.11.0 - 2026-11-08

### Breaking

- Error reporting now gives the reporter a copied `Error` with the source message, stack and own annotations, leaving the supplied value unchanged.

## 0.10.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.10.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.9.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.9.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.8.0 - 2026-11-04

### Breaking

- `SensitiveFieldConflict` reports all conflicting field names in one failure across an RPC group. Replace reads of the top-level `field`, `publicSchema` and `sensitiveSchema` with iteration over `error.conflicts`, whose entries contain those properties. When constructing the error, pass `{ conflicts }`; its message is derived from the entries.

## 0.7.0 - 2026-11-03

### Breaking

- `rpcBoundaryHandlers(group, options, handlers)` derives each operation's rejection schema independently. Replace the former `rpcBoundary(schema, options)` second argument with `options`; every operation must declare the fallback returned by `unexpected`. Effect and Stream handlers retain their own rejection types and required services.

## 0.6.0 - 2026-11-03

### Added

- Sensitive RPC failure schemas accept a constant encoded `redactionMask` annotation when a generic mask cannot decode. Policy definition returns a typed `InvalidRedactionMask` naming the field when its mask is incompatible.

### Fixed

- Declared failures alongside interruptions retain their classification and interruption. Native RPC exit schemas supply the complete failure schema, including stream rejections.

### Breaking

- Constrained sensitive failure schemas whose generic masks cannot decode must supply a non-secret encoded `redactionMask`; invalid definitions fail before the host listens.

## 0.5.0 - 2026-11-02

### Added

- Add `redactBrowserText` to mask quoted browser literals, including escaped quotes and multiline content, while preserving diagnostic shape and the existing server text policy.
- Add opt-in `browserErrors` settings for an Error log per report, signed-in `user.id` attribution and session enforcement. The starter enables all three.
- `@shivaedev/errors`' shared `TooManyRequests` accepts optional `key` and `retryAt` fields, preserving rate-limit details across RPC while still accepting message-only failures.

### Fixed

- Mask browser report messages and stacks before they reach diagnostic sinks and record reports at Error severity.
- Reject sensitivity conflicts through public encoded field names when registering an RPC's diagnostic policy.
- Map throws during RPC handler construction through the group boundary for unary and streaming handlers, including native RPC wrappers.
- Redact complete single- and double-quoted credential assignments, including spaces, escaped quotes and multiline values, while preserving surrounding public text.

### Breaking

- `@shivaedev/rate-limit` now fails with the shared `TooManyRequests`. Replace imports from `@shivaedev/rate-limit/TooManyRequests.ts` with `@shivaedev/errors/taxonomy.ts` and add `@shivaedev/errors` as a dependency. Use that shared schema in contract rejections and custom stores. Its `key` and `retryAt` fields are optional because other callers can create message-only failures; check for their presence before using them. The limiter continues to supply both fields. The old module is removed without an alias.

## 0.4.1 - 2026-11-01

### Fixed

- Mask rejected values in Schema error text (`got` and `Expected …, actual …`) and native issue inputs during diagnostic and wire redaction, including error reporting. Keep schema paths and expected types readable.

## 0.4.0 - 2026-10-31

### Fixed

- Derive encoded sensitive names separately for each RPC schema, keeping private fields in one method from changing public state and native failure decoding in another method.
- Keep the child key names of a fully masked field public elsewhere, including through native `OptionFromNullOr` encoding.

### Breaking

- Refuse RPC registration when a schema-sensitive field name also names a public field within that method's schemas, including nested fields, encoded names and middleware errors. Diagnostics cannot distinguish those plain values. Rename one field or mark both sensitive; fields in separate RPC methods may keep different sensitivity.
- `schemaSensitiveKeys` now returns an Effect. Native consumers must use `yield* schemaSensitiveKeys(group, extraKeys)` to obtain the predicate and handle `SensitiveFieldConflict` from `@shivaedev/errors/schemaFieldScope.ts`. `appHost` and Work Board's `boardLayer` include that failure in their Layer error channels.

## 0.3.0 - 2026-10-31

### Added

- `rpcBoundaryHandlers(group, boundary, handlers)` applies one boundary and unexpected mapping to a native RPC handler map, including Effect and Stream handlers and native RPC wrappers.
- Contract changes streams declare `WebSocketRequired` so HTTP clients can decode the protocol error.

### Fixed

- Hosted `$changes` subscriptions over HTTP fail with a message saying they need the WebSocket protocol.

## 0.2.0 - 2026-10-31

### Added

- `@shivaedev/errors/taxonomy.ts` exports class guards (`isConflict`, `isNotFound` and one `is<Class>` guard for every other taxonomy error). They narrow actual class instances and reject objects with matching tags.

### Fixed

- Logs, error reports, RPC failure data and exported spans share errors' database-key and URL policy. Database users and connection strings are masked under their diagnostic keys; URL user information, query values and fragments are masked in structured values and text.

### Breaking

- Import `schemaSensitiveKeys` from `@shivaedev/errors/schemaSensitiveKeys.ts` instead of server, and `redactRecord` from `@shivaedev/errors/redact.ts` instead of server's `redactingDiagnostics.ts`.
- Import schema sensitivity AST helpers from `@shivaedev/errors/schemaSensitiveAst.ts` instead of `@shivaedev/server/schemaSensitiveAst.ts`.
- Replace server's `redactOtlpUrl` with `redactUrl` from `@shivaedev/errors/sensitive.ts`. Replace server's `redactOtlpText(value, key, sensitive)` with `redactText(value, sensitive, undefined, key)` from `@shivaedev/errors/sensitive.ts`.
- Errors' redaction helpers now apply the same URL and database-key masking previously applied only to exported traces. Consumers should expect `<redacted>` for URL user information, query values and fragments, and for `db.user`, `db.user.name` and `db.connection_string` values.

## 0.1.3 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.

## 0.1.2 - 2026-10-30

### Fixed

- Report failures and defects masked by `rpcBoundary` through Effect's error reporters at Error severity with diagnostic redaction before returning the rejection.
- Log boundary-masked RPC failures once at ERROR with their redacted stack; keep declared rejections at INFO.

## 0.1.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.1.0 - 2026-10-27

### Added

- First release of `@shivaedev/errors`: the shared expected failures (`taxonomy.ts`), `rejectedField` and the secret-masking policy (`sensitive.ts`, `redact.ts`, `redactCause.ts`) that every Effect boundary uses, and `rpcBoundary` (`boundary.ts`), which keeps declared failures and maps every other failure to one declared fallback. Every module is browser-safe and depends only on `effect`.
