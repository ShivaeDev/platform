---
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: `storyKit({ extends: [...] })` is gone. Write one kit whose `create` opens what both need, and share the verbs as functions that take the engine.
- `@shivaedev/test-story`: `server/rpcSocketHost.ts` is gone. For a client that loses its connection, start the real server and drop its connection with `forwardingProxy` from `server/forwardingProxy.ts`.
- `@shivaedev/test-story`: `collectUntil` is gone from `server/until.ts`. Use `until` on a stream of the collected values, such as `Stream.scan(stream, (): readonly Value[] => [], (all, value) => [...all, value])`.
- `@shivaedev/test-story`: `resultOf` is gone from `server/answers.ts`. Use `answered` on `Effect.fromResult(result)`.
- `@shivaedev/test-story`: the `render` of a rendered screen takes only the node. Start a transition in the component that needs one.
- `@shivaedev/test-story`: `queries()` is gone from the OTLP receiver. Read `db.query.text` from its `spans`.
