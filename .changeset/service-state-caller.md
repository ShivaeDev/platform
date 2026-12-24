---
"@shivaedev/quality": minor
---

### Breaking

- `effect/service-model` reports a service whose `initialize` keeps the caller (`SessionUser`, `Subject` or `Identity`), as it does for every other service. Yield the caller in the application operation and give the service the values it works with. The module `callerContextData.ts` is gone and has no replacement.
