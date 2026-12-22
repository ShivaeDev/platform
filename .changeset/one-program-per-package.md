---
"@shivaedev/quality": patch
---

### Changed

- A full lint is faster, because its type-checking rules read one TypeScript 7 program per package instead of a TypeScript 6 and a TypeScript 7 one. `effect/boundary`, `effect/context-capture`, `effect/service-model`, `effect/failure-honesty`, `effect/unsafe-calls`, `effect/service-ids`, `boundaries/imported-change-keys` and the typed half of `suppressions/no-double-cast` moved. A lint without `--full` gains too.

### Fixed

- `effect/boundary` reports a Promise from a Node module, such as `rm` from `node:fs/promises`, in every package whose `tsconfig.json` names Node in `types`. It used to miss the call in a package where no other file loaded Node's types.
- `effect/boundary` reports a callback parameter that returns a Promise when its type comes through a function of an installed package, such as a callback passed to a function made with `Effect.fnUntraced`. Record findings you keep with `quality baseline write --rule effect/boundary`.
