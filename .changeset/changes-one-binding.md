---
"@shivaedev/changes": minor
---

### Breaking

- `Channel.open` and the `Frame`, `CommitFrame` and `Outcome` types from `@shivaedev/changes/frame.ts` are removed, along with Promise-driver settlement. Bind a transaction with `within(native)`, or record through `@shivaedev/sql`'s `transact` and `invalidateOnCommit`.
- `Channel.batch` is removed. Group writes in `transact` instead; changes recorded outside a transaction publish at once.
- `ChannelOptions.onPublishFailure` and the `PublishFailure` type from `@shivaedev/changes/publish.ts` are removed. Delete the option: a failed publish is always logged and the committed result stands. Put any retry or escalation in the `publish` function.
- The channel's `BeforeCommit` and `Sink` references are removed. Pass the hook as the `beforeCommit` option and the delivery as `publish`, and replace committed delivery in a scope with `CommittedSink`. The `BeforeCommit` hook type stays.
- `makeFrame` from `@shivaedev/changes/frame.ts` is removed, with no replacement: frames are internal to `within`.
- `contextualFrame` from `@shivaedev/changes/adapters/contextualFrame.ts` is removed, with no replacement: `within` runs the hook and sink on the caller's context itself.
- `makeBuffer(parent)` from `@shivaedev/changes/frame.ts` no longer takes a `kind`, and `Buffer` no longer has one, since every frame is a transaction. Drop the first argument.
- `publisher(name)` from `@shivaedev/changes/publish.ts` no longer takes a failure policy and always logs a failed publish. Drop the second argument.
