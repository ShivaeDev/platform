---
"@shivaedev/quality": patch
---

### Changed

- A Biome config that is extended from a package is found by its named entry in `exports` or by its file path. Patterns, conditions, arrays and a package's main entry are reported as a config that cannot be resolved; name the entry or the file instead.
