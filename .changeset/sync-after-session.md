---
"@shivaedev/test-kits": patch
---

### Fixed

- `@shivaedev/test-kits`: A story whose session ends while the screen syncs goes on with the page that follows. `sync()` failed there with "All fibers interrupted without error" when the page left before the sync was answered.
