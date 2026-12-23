---
"@shivaedev/test": minor
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/test`: `makeEffectIt` no longer takes `makeHarness`, and a test's body receives only Vitest's context. Yield the services of the Layer in the body, or call a function that yields them. The tester it returns has no `each` any more; use `it.effect.each`. The types `EffectTestBody`, `MakeEffectItResult` and `EffectItTest` are gone, and `EffectTest`, `EffectTester` and `MakeEffectItOptions` lost their harness parameter.
- `@shivaedev/test-sql`: `observeUntil` has no option `every` any more. It reads every 25 milliseconds.

### Added

- `@shivaedev/test`: A single test under `it.effect` or `it.live` can choose its clock with the option `{ clock: … }`, as a test from `makeEffectIt` can.
