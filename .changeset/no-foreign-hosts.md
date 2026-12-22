---
"@shivaedev/server": minor
---

### Breaking

- `adapters/makePlatformRuntime.ts` is gone. It carried Effect services into hosts outside Platform. Make the runtime with Effect's `ManagedRuntime.make(layer)`, which has the same `runPromise`, `runPromiseExit`, `contextEffect` and `dispose`. A Promise callback that needs the services of its request takes them with `Effect.context()` and runs with `Effect.runPromiseWith(services)`.
- `subscriptionSignal.ts` is gone. It joined the abort signals of a request that a host outside Platform served. `appHost` interrupts a handler when its client disconnects; elsewhere join signals with `AbortSignal.any`.
