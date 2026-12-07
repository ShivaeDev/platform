---
"@shivaedev/quality": minor
---

### Changed

- `@shivaedev/quality`: Quality runs Biome 2.6.9. Its existing `useArraySortCompare` now also reports `sort()` without a compare function on strings, so pass one such as `(left, right) => left.localeCompare(right)`.
- `@shivaedev/quality`: Biome 2.6.9's Baseline data marks more CSS features widely available, such as `light-dark()`, and `useBaseline` no longer reports them for any declared browser target. An application that supports a browser without such a feature keeps its own fallback.

### Added

- `@shivaedev/quality`: The Biome preset turns on Biome 2.6.9's new nursery rules that fit an Effect codebase: `noArrayDelete`, `noBufferConstructor`, `noCanvasToImage`, `noConfusingArraySplice`, `noDynamicRequire`, `noImmediateMutation`, `noLateCurrentTargetAccess`, `noTailwindConflictingClasses`, `noTripleSlashReference`, `noUnsafeSqliteInterpolation`, `noUselessBind`, `noUselessDefaultAssignment`, `noUselessNestedTernary`, `noUselessSetConstruction`, `noYamlEmptyMapKeys`, `noYamlEmptyMapValues`, `noYamlEmptySequenceEntries`, `useConsistentIndexedObjectStyle`, `useEarlyContinue`, `usePackageJsonValidLicense`, `useTopLevelRequire` and `useValidNamespaceImports`. Run `pnpm format` to apply the fixes Biome offers, then fix the rest by hand; an empty YAML map such as `pull_request:` becomes `pull_request: {}`.
- `@shivaedev/quality`: In tests and test-support kits the preset turns on `noExpectToHaveBeenCalledOnce`, `noReturnInTest`, `noTestGlobals`, `useCalledWith`, `useExpectEqualityMatcher`, `useExpectToHaveBeenCalled`, `useExpectToHaveBeenCalledTimes`, `useExpectToHaveLength` and `useSpyOn`, and in test files `noTestHooks`. Move setup and cleanup out of `beforeEach`, `afterEach`, `beforeAll` and `afterAll` into the story kit's `create`, releasing resources with `Effect.addFinalizer`; kits may still register hooks.
