---
"@shivaedev/quality": patch
---

### Changed

- `effect/failure-honesty` names `Effect.validate` and `Effect.partition` for collecting failures, and `noNewArray` names `Array.from({ length })`.

### Fixed

- `effect/boundary` accepts a call to a throwing helper inside `Effect.try`, which turns the throw into a typed failure.
- `files/named-after-export` accepts a file whose folder supplies a word from the middle of the export: `top-nav/DesktopGroup.tsx` exports `DesktopNavGroup`.
- `effect/service-folders` asks for no `service.ts` in a `services/<name>` folder under `test-support/`.
- `noLabelWithoutControl` knows `Checkbox`, `Input`, `RadioGroupItem`, `Switch` and `Textarea` as controls.
- `useVarsOnTop` is off. It refused `declare global { var x }`, which can only be written with `var`, and `noVar` already refuses every other `var`.
