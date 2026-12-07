---
"@shivaedev/quality": patch
---

### Fixed

- `effect/service-model` no longer reports "Initializer state carries a dependency" for a `Cache` or `ScopedCache` made with `requireServicesAt: "lookup"`, because each lookup takes its services from the caller. It still reports a lookup that closes over a service yielded in the initializer.
