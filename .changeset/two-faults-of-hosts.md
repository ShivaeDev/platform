---
"@shivaedev/discord": patch
"@shivaedev/server": patch
---

### Fixed

- `@shivaedev/discord`: a Discord bot whose handler works longer than a heartbeat, about 40 seconds, keeps its connection and finishes the work. It used to be cut off, and the event was lost.
- `@shivaedev/server`: a public file with a size or a date in its name, such as `icon-maskable-192.png`, is asked for again on each visit. The browser used to keep it for a year. Only files in `assets/` with a hash in their name are kept.
