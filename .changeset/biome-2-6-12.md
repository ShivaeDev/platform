---
"@shivaedev/quality": minor
---

### Quality rules

- Biome is at 2.6.12, and the preset turns on eight of its new rules: `noDeclarationsBeforeEarlyExit`, `noArrayReverse`, `noDuplicateLogicalOperands`, `noMisleadingLineBreaks`, `noMismatchedAccessorTypes`, `noMismatchedArraySpreadFallback`, `usePlaywrightWebFirstAssertions` and `useSvgViewBox`. The first finds the most: move a value below the early exits that do not read it. `noArrayForEach` is gone from Biome, and `noForEach` reports the same calls.
