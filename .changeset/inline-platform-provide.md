---
"@shivaedev/quality": minor
---

### Added

- `effect/inline-platform-provide` reports a platform service built inline in core code, such as `Path.Path.pipe(Effect.provide(NodePath.layer))`: `Effect.provide` or `Layer.provide` of an `@effect/platform-node` or `@effect/platform-bun` layer applied directly to an Effect service tag. Yield the tag from the environment and provide the layer once at the composition root. Entry modules, `adapters/`, `test-support/`, tests and tool configs are not checked; record existing debt with `quality baseline write --rule effect/inline-platform-provide`.
