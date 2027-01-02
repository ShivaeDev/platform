---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: Effect's modules that are named like a global, such as `Array`, `Number`, `String` and `Record`, are imported under their own names, and the new rule `imports/effect-names` reports `Array as Arr`. Run `quality fix` once: it renames them back. Where a file also needs the global of that name, it writes `Array.Array`, `Number.Number` or `String.String`, which Effect exports for that.
