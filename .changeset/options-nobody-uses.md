---
"@shivaedev/contract": minor
"@shivaedev/github": minor
"@shivaedev/server": minor
"@shivaedev/test-sql": minor
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/github`: A list has no `onDecodeError` and no `skipped`. An item that does not match your schema fails the call, as it did without the option. Make a field optional in the schema when GitHub may leave it out.
- `@shivaedev/server`: `rpcPath` of a host and `changes` of its database settings are gone. Calls go to `/rpc`, where every client sends them, and the channel for live updates comes from the name of the database. Delete both.
- `@shivaedev/test-story`: `screenPending` is gone. Give the screen driver `activity` from `clientActivity`, which knows the work of a contract client.
- `@shivaedev/test-sql`: `tableColumns` is gone. Ask PostgreSQL's `information_schema.columns` in your story.
- `@shivaedev/contract`: `isLiveConnection` is gone. Only `screenPending` used it.
