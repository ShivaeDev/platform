---
"@shivaedev/contract": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/contract`: A query with a `readPolicy` asks it also when another operation or a tool runs it with `.run(…)`, so its `run` can fail with `QueryReadDenied` and with what the policy fails with. Where the types don't allow that, answer it, with `Effect.catchTag("QueryReadDenied", () => …)`. A job has no person, so move what it shares with such a query into a function that both call. For a tool of `mcp`, answer it with what a stranger should hear, such as `Effect.catchTag("QueryReadDenied", () => new NotFound({ message: "That list does not exist" }))`, or they read that something went wrong.
- `@shivaedev/sql`: An entry of `where` that may be `undefined` does not compile, and an `undefined` that gets there is refused, because it used to find every row. For a filter that somebody may leave empty, leave the entry out: `where: { ...(tag === undefined ? {} : { tag }), userId }`.
