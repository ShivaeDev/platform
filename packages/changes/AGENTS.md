# @shivaedev/changes

You are changing the boundary between a committed write and the notification that tells readers to refresh. Announcing a write before it commits can refresh readers for data that rolls back. So this package gives recorded changes one ordered buffer per transaction owner and lets the owner's real commit decide when they leave it. It also owns the record-key format by which contract queries, SQL writes and subscriptions name the same records and buckets. It does not own the database or the delivery.

When goals conflict, they win in this order:

1. **Preserve the native transaction's outcome.** A successful body is not a successful commit. Interruption must not erase an announcement for a commit that landed, and a failed `publish` is logged, because the write is already saved.
2. **One after-commit mechanism, one boundary per owner.** Extend the channel instead of creating another one. What one owner commits is announced even when another rolls back; nested work for the same owner belongs to its enclosing transaction.
3. **Recording is explicit.** Write code names what needs refreshing. Do not infer application changes from arbitrary data.
4. **The channel knows no driver.** Bindings such as `sql/src/transact.ts` belong in their packages. Durable delivery, cache policy and the meaning of a change stay outside.

`within` relies on the function that it wraps: it runs the body once, succeeds only after the commit, and a transaction inside another one undoes only its own part. A function that wraps the body alone and commits later announces data that may never arrive. Work that `beforeCommit` did must not happen twice, so a binding with a `beforeCommit` gives the rest as `publishCommitted`.
