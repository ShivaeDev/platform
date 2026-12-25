---
"@shivaedev/quality": patch
---

### Changed

- Four Biome rules let harmless code pass. A function or callback may be empty, while an empty `catch`, `.catch(() => {})` and an empty branch stay refused. A component may take a fixed text as its `id`, such as `<Profiler id="App">`, unless a label or an `aria-` attribute in the file refers to it. A literal may be widened, as in `["--wide" as string]`. `delete record[key]` passes, because TypeScript already refuses it on a readonly record.
- `biome/lint/nursery/noUnsafeTypeAssertion` names the repair: let TypeScript check the value with an annotation, decode it, brand it or narrow it.
