---
"@shivaedev/quality": patch
---

### Fixed

- `quality lint` gives the same report whether or not a package is built. Biome no longer takes types from build output that git ignores, and `code/unused` no longer counts a dependency as used because a built `bin` or a built declaration file imports it. A leftover `dist` therefore no longer hides an unused dependency or makes `quality baseline prune` remove a valid entry.
