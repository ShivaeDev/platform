---
"@shivaedev/contract": minor
---

### Breaking

- `query` takes no `serverReads`, and `QueryServerReads.ts` is gone. A live query without `reads` already listens on what its repository and `readSql` reads filter by. When a handler learns its keys from a native `sql` read, record them in `run` before the statement that uses them: `yield* recordRead(keys)` from `@shivaedev/changes/readRecorder.ts`. A failure of that lookup is then a failure of `run`.
- `queryKeys.ts` is gone. The host resolves and checks a subscription's queries itself.
