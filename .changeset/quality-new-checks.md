---
"@shivaedev/quality": minor
"@shivaedev/create-app": patch
"@shivaedev/test-story": patch
---

### Added

- `@shivaedev/quality`: The Biome preset turns on `noConditionalExpect`, `noJasmineGlobals`, `noOuterScopeInIsolatedFunctions`, `noTailwindRawColors`, `noUnresolvedDefaultImport`, `noUselessReExportAll` and `useMathTrunc`. An `expect` that runs only under a condition is a finding, because such a test can pass without checking anything. A Tailwind class with a raw palette color is a finding; use a color token of the app's theme instead. An application with many raw colors records them with `quality baseline write` and lowers the count over time.
- `@shivaedev/quality`: `code/unused` reports an entry of a catalog in `pnpm-workspace.yaml` that no package references.

### Changed

- `@shivaedev/quality`: `tsconfig/base.json` no longer repeats settings that are defaults of TypeScript 7: `strict` and its parts, `noUncheckedSideEffectImports`, `libReplacement` and `stableTypeOrdering`. The checks stay the same; a config on an older TypeScript has to set them itself.
- `@shivaedev/create-app`: A printed command quotes only the words that a shell would split or change.
- `@shivaedev/test-story`: The rerun command of a failed story quotes only the words that a shell would split or change, so it reads `vitest run src/a.spec.ts -t 'name of the story'`.
