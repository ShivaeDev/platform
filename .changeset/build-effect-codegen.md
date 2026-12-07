---
"@shivaedev/build": minor
---

### Changed

- The generator writes its files with Effect's `Codegen` module instead of its own code builder. A file whose imports share no name is written byte for byte as before. When two imports share a name, the one the file uses first keeps it and the other takes the suffix `1`, not `2`, so such a file is rewritten once on the next run. An import line that names both types and values lists them in the order of their names.

### Fixed

- A struct field, operation or rejection named `__proto__` is written as the computed key `["__proto__"]`, so the generated object holds it instead of taking its value as the object's prototype.

### Breaking

- `@shivaedev/build/code.ts` and `@shivaedev/build/importNames.ts` are removed. The plans that `emit` and `emitList` take hold Effect's `Codegen.Import` values, and `formCode` builds a `Codegen.Fragment` in a `Codegen.Module`. These were the generator's internals: write generated TypeScript with `Codegen` from `effect` instead.
