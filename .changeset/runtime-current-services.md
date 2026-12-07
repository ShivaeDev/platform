---
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: `PlatformRuntime.runWithServices(services, evaluate)` is replaced by `withCurrentServices(evaluate)`, an Effect that runs the Promise callback with the calling fiber's services instead of taking a `Context` as a parameter. Provide the overrides to the Effect: replace `runtime.runWithServices(Context.make(Greeting, "request"), evaluate)` with `Effect.runPromise(runtime.withCurrentServices(evaluate).pipe(Effect.provideService(Greeting, "request")))`. Promise code that already holds a `Context` runs `Effect.runPromiseWith(services)(runtime.withCurrentServices(evaluate))`. A nested call started through the runtime's `runPromise` now inherits the outer call's services and replaces only its own overrides; before, it replaced the outer overrides wholesale.
- `@shivaedev/server`: `PlatformRuntime`, `PlatformRuntimeOptions`, `PlatformRuntimeServices` and `PlatformRuntimeBuildError` moved from `@shivaedev/server/platformRuntime.ts` to `@shivaedev/server/adapters/makePlatformRuntime.ts`, beside `makePlatformRuntime`, because the runtime's Promise callback belongs in an adapter. Import them from the new path.
