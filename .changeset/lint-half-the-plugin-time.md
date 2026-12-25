---
"@shivaedev/quality": patch
---

### Changed

- `quality lint` finishes about a fifth sooner in a large repository: the Biome plugins need half the processor time, and the rules that ask the compiler for names skip files that cannot match.
