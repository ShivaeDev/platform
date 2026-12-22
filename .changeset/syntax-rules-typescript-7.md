---
"@shivaedev/quality": patch
---

### Changed

- `react/jsx-conditionals`, `suppressions/no-double-cast`, `structure/no-barrel`, `tests/follow`, `files/folder-names`, `files/other-names`, `suppressions/biome-overrides`, `manifests/source-first` and the bundler entries of `code/unused` read syntax with TypeScript 7.
- `tests/story-specs` finds what a `.unit` test runs through the imports of each module it reaches. It no longer follows a runner that is destructured from `Effect`, named by a variable, re-exported by `export * from "effect/Effect"`, or loaded with `require` or `import()`.

### Fixed

- `files/other-names` follows a package import alias that leads into another workspace package or has the longer suffix of two patterns, so it now names stylesheets it did not see before.
