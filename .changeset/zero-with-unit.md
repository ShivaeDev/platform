---
"@shivaedev/quality": patch
---

### Fixed

- `quality fix` no longer rewrites `--gap: 0px` to `--gap: 0`, which made every `calc(var(--gap) + 1rem)` invalid, so the browser dropped the whole declaration. The rule behind it, `noZeroLengthUnit`, is off: a zero with its unit is correct everywhere. Run `quality baseline prune` to drop its recorded findings.
