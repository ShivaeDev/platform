---
"@shivaedev/changes": minor
---

### Breaking

- `Channel.open` and the `Frame`, `CommitFrame` and `Outcome` types from `@shivaedev/changes/frame.ts` are removed, along with Promise-driver settlement. Bind a transaction with `within(native)`, or record through `@shivaedev/sql`'s `transact` and `invalidateOnCommit`.
- `Channel.batch` is removed. Group writes in `transact` instead; changes recorded outside a transaction publish at once.
- `ChannelOptions.onPublishFailure` and the `PublishFailure` type from `@shivaedev/changes/publish.ts` are removed. Delete the option: a failed publish is always logged and the committed result stands. Put any retry or escalation in the `publish` function.
- The channel's `BeforeCommit` and `Sink` references are removed. Pass the hook as the `beforeCommit` option and the delivery as `publish`, and replace committed delivery in a scope with `CommittedSink`. The `BeforeCommit` hook type stays.
- `within`'s native combinator now receives a body that requires the channel's services, and `TransactionBoundary.committed` requires them too, instead of running on a context captured when the frame opened. A native combinator that passes its body through unchanged needs no edit.
