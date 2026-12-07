---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: In tests and test-support kits the Biome preset turns on `useExpectToStrictEqual`, which reports `toEqual` because it ignores prototypes, `undefined` properties and array sparseness. Replace it with `toStrictEqual`, as Biome's unsafe fix does (`biome lint --only=nursery/useExpectToStrictEqual --write --unsafe` on the test files), then repair the comparisons that start failing: compare a Schema class result with an instance of that class (`new InvoiceLine({...})`), and copy null-prototype rows, such as those `node:sqlite` returns, into plain objects or compare their entries.
