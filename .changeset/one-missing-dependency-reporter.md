---
"@shivaedev/quality": minor
"@shivaedev/test": patch
---

### Added

- Quality: `imports/manifest` also judges npm packages. Runtime code of a published package cannot import an npm package that only its `devDependencies` name.

### Breaking

- Quality: `imports/manifest` alone reports an undeclared dependency. The preset no longer turns on Biome's `noUndeclaredDependencies`, and `code/unused` no longer reports knip's `unlisted`. Move an exception or a baseline entry for either to `imports/manifest`.

### Fixed

- Test: The package declares `vitest`, which its runner modules import, as an optional peer.
