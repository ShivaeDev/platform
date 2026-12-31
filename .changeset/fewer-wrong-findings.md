---
"@shivaedev/quality": minor
---

### Breaking

- `suppressions/no-double-cast` is now `suppressions/hidden-casts` and reports only a type taken without `as`, such as `const user: User = JSON.parse(text)` or a row type on a `sql` tag. Biome's `noUnsafeTypeAssertion` already reports every double cast. Write the new name where a baseline or an exception in `quality.config.ts` has the old one, or remove the entry if it was for a double cast.

### Changed

- Biome's `useSvgViewBox` is off. All 8 findings in our applications were correct drawings, such as a chart that places its marks in percent or a legend line of 26 by 8 pixels. Remove your exceptions for it.

### Fixed

- `noDeclarationsBeforeEarlyExit` accepts a value from a React hook above an early return, because a hook cannot move below it.
