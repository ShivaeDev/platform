# Changelog

## 0.21.1 - 2027-01-01

### Changed

- Publish internal changes that other packages of this release build on.

## 0.21.0 - 2027-01-01

### Added

- Ask `isAhead(moment)` in a query, a read policy or a delegation rule, and an open page changes when that moment comes, such as when an invitation expires or a coach's access ends.

## 0.20.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.20.0 - 2026-12-25

### Breaking

- a channel from `makeChannel` no longer has `Observer` and `CommittedSink`, and `@shivaedev/changes/observe.ts` is gone. Watch the changes inside `publish`, and pass what should run after a commit as the option `publishCommitted`.

## 0.19.0 - 2026-12-25

### Breaking

- Remove the types `CompositeItemKey` and `SingleColumnItemKey`. `collection(…).item(id)` returns `ItemKey` for every id.

## 0.18.1 - 2026-12-23

### Fixed

- a bucket key now also refreshes the queries on the whole table, as an item key does. A raw SQL write that announced only its buckets left an open list of the whole table old.

## 0.18.0 - 2026-12-23

### Breaking

- `collectionInvalidationKeys` is gone, because a list key now refreshes every query on its table, also those on one row or one bucket. Write `notes.list` in place of `...collectionInvalidationKeys("notes")`.

## 0.17.0 - 2026-12-23

### Breaking

- the `Observer` of a channel changes in the same way, and the type `Observation` is gone. Nobody can observe recorded or rolled-back changes any more.
- `makeCapture` from `capture.ts` is gone. In a test, `expectPublished` from `@shivaedev/test-kits/sql/testing.ts` checks the published keys.
  - Before: `const capture = yield* makeCapture<unknown>(); yield* save.pipe(Effect.provide(capture.layer(ChangeObserver)));` and then a check of `yield* capture.attempted`
  - After: `yield* save.pipe(expectPublished(keys))`

## 0.16.0 - 2026-12-23

### Breaking

- `collection` no longer takes a fourth argument that names lists over several columns, such as `ownerDay` for one person's day. Instead of `collection("entries", Schema.Number, { ownerId: Schema.String }, { ownerDay: ["ownerId", "day"] })` write `collection("entries", Schema.Number, { ownerId: Schema.String })`, and announce `entries.bucket.ownerId("alice")` instead of `entries.bucket.ownerDay({ ownerId: "alice", day: 1 })`. Keep `bucket(Schema.String)` on `ownerId` in the model. A query that filters by both columns then runs again for every change to that owner's entries.
- `CommandPublisher` has no `recover`; delete it from your own publisher.

## 0.15.2 - 2026-12-23

### Fixed

- a key from `collection` whose schema stores another form than its value carries that schema, so `readSql` can encode it.

## 0.15.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.15.0 - 2026-12-08

### Breaking

- `Channel.open` and the `Frame`, `CommitFrame` and `Outcome` types from `@shivaedev/changes/frame.ts` are removed, along with Promise-driver settlement. Bind a transaction with `within(native)`, or record through `@shivaedev/sql`'s `transact` and `invalidateOnCommit`.
- `Channel.batch` is removed. Group writes in `transact` instead; changes recorded outside a transaction publish at once.
- `ChannelOptions.onPublishFailure` and the `PublishFailure` type from `@shivaedev/changes/publish.ts` are removed. Delete the option: a failed publish is always logged and the committed result stands. Put any retry or escalation in the `publish` function.
- The channel's `BeforeCommit` and `Sink` references are removed. Pass the hook as the `beforeCommit` option and the delivery as `publish`, and replace committed delivery in a scope with `CommittedSink`. The `BeforeCommit` hook type stays.
- `makeFrame` from `@shivaedev/changes/frame.ts` is removed, with no replacement: frames are internal to `within`.
- `contextualFrame` from `@shivaedev/changes/adapters/contextualFrame.ts` is removed, with no replacement: `within` runs the hook and sink on the caller's context itself.
- `makeBuffer(parent)` from `@shivaedev/changes/frame.ts` no longer takes a `kind`, and `Buffer` no longer has one, since every frame is a transaction. Drop the first argument.
- `publisher(name)` from `@shivaedev/changes/publish.ts` no longer takes a failure policy and always logs a failed publish. Drop the second argument.

## 0.14.4 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.14.3 - 2026-12-07

### Changed

- the `recordRead` span `ReadRecorder.recordRead` is now `Changes.recordRead`. Update trace queries, dashboards and alerts that match the old name.

## 0.14.2 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.14.1 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.14.0 - 2026-11-19

### Added

- `SingleColumnBucketKey` and `SingleColumnItemKey` from `@shivaedev/changes/compositeKeys.ts`. A collection's single-column bucket keys and numeric-id item keys now have these types, so code that takes keys can tell they span one column. String-id item keys stay `ItemKey`, because a string spelled as `compositeId` marks the key composite at runtime.

## 0.13.0 - 2026-11-18

### Added

- `CommandPublication.publish(keys, sync)` takes the command's sync token, a `SyncToken` from `@shivaedev/changes/syncToken.ts`, and delivers it behind the keys. The default publisher hands it to the `SyncDelivery` reference from the same module.

## 0.12.0 - 2026-11-11

### Added

- `recordRead(keys)` and the `ReadRecorder` reference in `@shivaedev/changes/readRecorder.ts` let a read name the keys it listens on from its own arguments, before its statement is sent.
- Tuple bucket keys are typed `CompositeBucketKey`, and item keys built from a `compositeId` are typed `CompositeItemKey`; `compositeId` returns the branded `CompositeId`. Both keys carry a runtime mark that `isComposite(key)` from `@shivaedev/changes/compositeKeys.ts` reads. Their key strings are unchanged.
- `recordRead(keys, { inferred: true })` marks keys a library worked out from a read's arguments; a live subscription uses them only for a query that declares no keys.
- `collection()` takes a fourth argument that declares buckets over an ordered tuple of columns, such as `{ ownerDay: ["ownerId", "day"] }`, and builds each key with `entries.bucket.ownerDay({ ownerId, day })`. A tuple key is an ordinary bucket key, so a query of one owner's day reruns only for writes to that owner and day.
- `decodeBucketValue(schema)` from `@shivaedev/changes/buckets.ts` returns the decoder that `declaredBuckets` uses for bucket values.

## 0.11.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.11.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.10.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.10.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.9.0 - 2026-11-03

### Added

- `commandPublication.ts` exports the `CommandPublication` port, its `CommandPublisher` interface and typed `CommandPublicationError`. The default publishes local Reactivity invalidations.
- Add `collectionInvalidationKeys` to refresh every list, item and bucket reader of a collection, with optional session scoping. Bucket read dependencies now include the collection wildcard.

### Breaking

- `@shivaedev/changes/keys.ts` no longer accepts a context argument in `readKeys`, `invalidationKeys` or `collectionInvalidationKeys`. Remove account prefixes and context arguments from server registrations and publications; use plain model record and bucket keys. For custom client cache coordination, import `KeyContext`, `clientReadKeys` and `clientInvalidationKeys` from `@shivaedev/contract/clientKeys.ts` instead. `bind` and `makeClient` handle this automatically.

## 0.8.0 - 2026-11-02

### Added

- Capture recorded, attempted and discarded change batches through `makeCapture` and its Layer while preserving delivery and enclosing observations.

## 0.7.0 - 2026-11-02

### Added

- `@shivaedev/changes/keys.ts` exports `isBucketSchema` to check whether a schema decodes to string or number keys, including nullable and optional model fields. `declaredBuckets` includes this check as `supported`.
- Give native transaction adapters a boundary that restores interruption during connection acquisition and records a commit before pending interruption resumes.

### Fixed

- Exceptions in change observers are logged without stopping sink delivery or changing transaction outcomes, including SQL change observations.

### Breaking

- Transactions inside `batch` now publish at their outermost transaction's commit, honoring the scoped `CommittedSink`, instead of waiting for the batch to end. Use an enclosing transaction when writes and their changes must commit together, or coalesce in the sink when independent transactions need grouped delivery. Nontransactional batch changes still wait for the batch to end, and rolled-back transactions publish nothing.
- SQL repository registration rejects annotated bucket fields whose decoded schemas cannot be represented by change keys, with `BucketRegistrationError.invalidFields` naming the rejected fields. Use string or number schemas, optionally nullable or optional, for bucket values. Codecs such as `Schema.NumberFromString` remain supported. Replace opaque declarations with an explicit string or number schema and refinements. When constructing `BucketRegistrationError` directly, supply `invalidFields` (an empty array for field-name mismatches).
- The native adapter passed to `within` now receives a `TransactionBoundary` as its second argument. Unary adapters remain compatible. Wrap a native combinator that already accepts a second options argument as `(body) => native(body, options)` to keep those options explicit.

## 0.6.0 - 2026-10-30

### Added

- `changes/keys.ts` exports `recordKey` for raw record dependencies and `compositeId` for composite identities, including bigint components encoded as decimal strings.

### Changed

- SQL repository writes and manual invalidations build record keys through `changes/keys.ts`, sharing the format used by subscriptions. Existing key strings remain unchanged.

## 0.5.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.5.0 - 2026-10-28

### Added

- Mark model fields with `bucket(schema)` from `@shivaedev/changes/buckets.ts`. SQL repositories announce each written record and its old and new buckets after commit, including inserts, deletes, void writes and conflict writes. Bucket codecs decode stored values before building query keys; absent values have no bucket. Bucket writes require PostgreSQL 18 or later for atomic old-row observations.

### Fixed

- Enforce declared query read policies at the hosted RPC handler boundary, including contracts without identity middleware, whose viewer is anonymous. Query RPC error schemas include `QueryReadDenied` so native clients receive typed refusals before handlers run.
- Keep collection methods and untyped schema internals from making data parameters appear to carry callable services. Direct service implementations, nested dependency fields and service arrays remain subject to `effect/service-parameters`.

### Breaking

- Move key imports from `@shivaedev/contract/keys.ts` to `@shivaedev/changes/keys.ts`. Declare bucket fields with `collection(name, idSchema, fields)` and publish affected buckets alongside record keys.
- Replace collection policy maps, `mergeReadPolicies`, `ReadPolicy` and `ReadPolicyMemoWindow` with each query's `readPolicy(payload, viewer)`. Declare the same query's live scope with `reads(payload, viewer)`. Bound query atoms and subscriptions refuse missing policies with a declaration error; one-off query `run` calls remain available. Denied queries refuse the entire subscription. Server adapters replace `QueryReads` and `ChangesReads` with `QueryDefinition` and `ChangesQueries`. Custom middleware calls `authorizeReads(effect, request, viewer)` and declares `MissingReadPolicy` and `QueryReadDenied` errors.
- Custom subscription adapters yield `ChangesQueries.resolve(references)`, call `querySubscription(requests, viewer)` and pass the authorized result to `makeLiveServer.subscribe(subscription, context)`. Metadata values expose `QueryDefinition.definition` and `CommandInvalidation.invalidates` instead of bare definitions and callbacks. Yield the Effect returned by `queryKeys(queries, references)` when projecting keys for a custom stream. `resolveChanges` supplies the authorized subscription in hosted applications. Changed hints can carry query positions so bindings can rerun session-scoped reads without deriving session scopes in the browser.
- Remove `appHost`'s `readPolicy` option and module policy registration. Session and permission middleware apply query policies using the current session viewer. Handle the new typed policy errors in native clients, including `QueryReadDenied` on query RPCs without identity middleware; widen explicit query error annotations accordingly.
- Replace `sessionCommandChanges` with `commandChanges` for custom session middleware. Command invalidation callbacks can receive the session viewer as their third argument. Announce viewer buckets there; background writers must explicitly publish those bucket keys after commit.
- Built-in admin queries declare their permission policies alongside their schemas and read scopes. Consumers keep supplying the existing session and permission middleware layers.
- Local Work Board and Fleet queries declare their existing loopback read access explicitly so their generated live subscriptions remain available.
- `withChangeCoverage` now requires every declared record and bucket key, and a table name alone no longer covers a raw write. Migrate `covers` values from strings to typed item and bucket keys, and record `invalidationKeys(changedKeys)` through `invalidateOnCommit`. Repository writes declare their own keys automatically; raw writers declare all affected records and buckets.
- Bulk repository writes retain every record key instead of replacing them with `<table>:*` above 1,000 rows. Consumers observing raw notifications should handle the complete key set, which can span several NOTIFY payloads.
- Direct callers of the repository implementation helpers must pass a `RepositoryChanges` boundary to `makeCompositeCrud`; `versionedStatements` no longer returns `returningKeys`. Use the boundary's `returning()` fragment so void writes retain the row's bucket fields.

## 0.4.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-changes` to `@shivaedev/changes`. Change dependency declarations and imports from `@shivaedev/effect-changes/...` to `@shivaedev/changes/...`; module paths inside the package are unchanged.

## 0.3.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.3.1 - 2026-10-18

### Fixed

- `beforeCommit` preserves services scoped by the committing transaction when supplying its captured dependencies.

## 0.3.0 - 2026-10-13

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`.

## 0.2.1 - 2026-10-12

### Added

- `makeChannel` accepts a typed `beforeCommit` hook and exposes a scoped `BeforeCommit` reference. `within` runs it with the deduplicated root changes inside the native transaction; a hook failure rolls back instead of publishing. Direct driver bindings can run `CommitFrame.beforeCommit` before their callback returns.
- `CommittedSink` can override transaction publication while retaining the ordinary sink for unframed records and batches.

### Changed

- Explain the package's purpose, transaction model and usage in the README, add agent guidance and package north-star and roadmap docs, and publish `docs/` with the README while keeping agent guidance out of the package.
- Build package JavaScript, declarations and source maps with TypeScript 7.

## 0.2.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/effect-changes`: `@shivaedev/effect-changes/channel.ts` (`Channel`, `ChannelOptions`, `makeChannel`), `@shivaedev/effect-changes/frame.ts` (`Frame`, `Outcome`), `@shivaedev/effect-changes/observe.ts` (`Observation`, `Observer`), `@shivaedev/effect-changes/publish.ts` (`Publish`, `PublishFailure`)

## 0.1.1 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Validate packed consumers and executable bins through the shared workspace gate.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.1.0 - 2026-09-26

### Added

- Add `makeChannel`: record changes inside a transaction and publish them once,
  deduplicated by key, only after the outermost frame for their owner commits.
  Nested frames merge on commit and are discarded on rollback; frames are kept
  per transaction owner.
- Wrap exit-reporting native transactions with `within`, Promise-committing
  drivers with `open` and `settle`, and non-transactional work with `batch`.
- Publish exactly when the database committed, including when the caller is
  interrupted while `COMMIT` is in flight.
- Log a sink failure after commit, whether a failed Effect, a defect or a
  synchronous throw, and keep the committed result by default;
  `onPublishFailure: "die"` raises a defect instead.
- Expose `channel.Sink` and `channel.Observer` as `Context.Reference`s: tests
  can swap the sink for a scope and observe every recorded, published and
  discarded change.
