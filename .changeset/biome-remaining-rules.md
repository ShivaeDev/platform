---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: The Biome preset turns on the Biome 2.6.9 rules it left off that report real defects or settle one way to write a construct, among them `noAwaitInPromiseMethods`, `noConstantComparisons`, `noDuplicateMapKeys`, `noImpliedEval`, `noInvalidFetchOptions`, `noInvalidRemoveEventListener`, `noMissingThrow`, `noReturnInFinally`, `noUselessAssignment`, `noUselessAwait`, `noUselessSplice`, `noUselessTypeAssertion`, `useNullishCoalescing`, `useSetSize`, `noEnum`, `noNamespace`, `noParameterProperties`, `noProcessEnv` and, in tests and test-support kits, `useExpectToContain`. The CSS, Markdown and package.json rules among them include `noUndeclaredCustomProperties`, `noTailwindLegacyUtilities`, `useConsistentLightnessNotation`, `useLogicalProperties`, `useFencedCodeLanguage`, `useSingleTopLevelHeading`, `usePackageJsonValidCpu` and `usePackageJsonValidEngines`. Run `pnpm format` to apply the fixes Biome offers and fix the rest by hand: clear an array with `array.length = 0` instead of `array.splice(0)`, iterate with `for...of` instead of `forEach`, give each fenced code block a language such as `text`, write OKLCH lightness as a percentage, and read configuration through Effect's `Config` instead of `process.env`.
