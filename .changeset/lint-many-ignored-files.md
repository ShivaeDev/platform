---
"@shivaedev/quality": patch
---

### Changed

- Lint a repository with thousands of ignored files faster. Ignored files that share a folder now reach Biome as one pattern, which took a lint of Platform with its 2,211 generated icons from 50 to 36 seconds.
