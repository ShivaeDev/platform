---
"@shivaedev/quality": minor
---

### Changed

- `tests/named-values` reports a number only where it is written into `toBe` or `toHaveLength`. It no longer follows a constant of the spec.
- `tests/spec-helpers` knows a reader by the names of the methods that it calls, and no longer asks for their types.
- `tests/global-retries` also reports `test.retry` in a Vitest config and `--retry` in a script that runs Vitest. It reads the options where they are written and no longer follows variables.

### Breaking

- `tests/story-setup` is gone. `tests/spec-helpers` now reports a test that writes a fixture file, and a helper is no longer reported for a name such as `makeOrder` alone. Move settings and exceptions of `tests/story-setup` in `quality.config.ts` to `tests/spec-helpers`, and run `quality baseline write --rule tests/spec-helpers` if your baseline holds entries of the old rule.
