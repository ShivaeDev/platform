---
"@shivaedev/contract": minor
---

### Breaking

- `@shivaedev/contract`: Two pieces for a host that serves operations by hand got simpler. `subscribe` returns the stream of updates, so drop the `Stream.unwrap` around it. `authorizeReads` reads the viewer from `CurrentViewer`, so drop its third argument and provide `CurrentViewer` where you passed another one. The schema `QueryUpdate`, `policyContext` and `RunFailure` are gone; the type `QueryUpdate` stays, and `Failure` is what `RunFailure` was.
