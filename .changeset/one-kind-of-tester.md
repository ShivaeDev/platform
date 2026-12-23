---
"@shivaedev/test": minor
---

### Breaking

- `makeEffectIt` no longer takes `makeHarness`, and a test's body receives only Vitest's context. Yield the services of the Layer in the body, or call a function that yields them. The tester it returns has no `each` any more; use `it.effect.each`. The types `EffectTestBody`, `MakeEffectItResult` and `EffectItTest` are gone, and `EffectTest`, `EffectTester` and `MakeEffectItOptions` lost their harness parameter.

### Added

- A single test under `it.effect` or `it.live` can choose its clock with the option `{ clock: … }`, as a test from `makeEffectIt` can.
