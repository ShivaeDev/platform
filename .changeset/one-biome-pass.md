---
"@shivaedev/quality": patch
---

### Changed

- `quality lint` starts Biome once for all its rules in a full run instead of twice, and needs about a third less processor time for it. The findings stay the same.
- The `ambient-runtime` Biome plugin takes about half the time. Its browser I/O bans moved to a plugin of their own, `browser-io`, with the same messages.
