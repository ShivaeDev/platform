---
"@shivaedev/quality": patch
---

### Fixed

- `quality fix` no longer changes what three `if`s in a row or inside each other do. Biome's fixes for `useElseIf` and `useCollapsedIf` wrote the middle one twice, so its block ran twice or its condition was asked twice. Both findings stay, and you join the `if`s yourself. Look through your code once for two blocks in a row with the same condition.
