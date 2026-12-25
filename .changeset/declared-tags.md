---
"@shivaedev/quality": patch
---

### Changed

- `effect/service-parameters` accepts every parameter typed as `RpcMiddleware.AnyService` or `Context.Key<any, any>`, because such a tag names no service. It now reports a service that a method of an object or a class takes because a library's interface says so; a function passed directly to a call is still accepted.
- `effect/context-capture` accepts a runtime built from `Layer.build(…)` or `Context.merge(…)` written as direct calls. Write a piped or curried form that way.
