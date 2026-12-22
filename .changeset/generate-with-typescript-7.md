---
"@shivaedev/build": patch
---

### Changed

- `shivaedev-build generate`, the Vite plugin and the Vitest setup read an application's types through TypeScript 7, the compiler that type-checks it, and the package no longer installs TypeScript 6. The first run, a run with nothing to do and each regeneration in the dev server take less than half the time they took, and a run with nothing to do starts no compiler.
- The generated files stay the same, except that a field written after an object spread, such as `durationMs` in `{ ...job, durationMs }`, comes last in its struct instead of first.
- An operation may return a type that is left with no fields, such as `Omit<{ a: number }, "a">` or `Record<never, number>`; it travels as an empty object. `generate` used to refuse it, because it could not tell such a type from a record keyed by a branded literal, which it still refuses.

### Fixed

- `generate` notices an edit to the `imports` or `exports` of a `package.json`. It used to report the modules as unchanged until another input changed.
