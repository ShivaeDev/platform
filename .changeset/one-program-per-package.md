---
"@shivaedev/quality": patch
---

### Changed

- A full lint is faster, because its type-checking rules read one TypeScript 7 program per package instead of a TypeScript 6 and a TypeScript 7 one. `effect/boundary`, `effect/context-capture`, `effect/service-model`, `effect/failure-honesty`, `effect/unsafe-calls`, `effect/service-ids`, `boundaries/imported-change-keys` and the typed half of `suppressions/no-double-cast` moved. A lint without `--full` gains too.

### Fixed

- `effect/boundary` reports a Promise from a Node module, such as `rm` from `node:fs/promises`, in every package whose `tsconfig.json` names Node in `types`. It used to miss the call in a package where no other file loaded Node's types. Record what you keep with `quality baseline write --rule effect/boundary`.
