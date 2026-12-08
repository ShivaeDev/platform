---
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/server`: the browser trace route reads its body through `@shivaedev/http`'s `readBoundedBody`, so a browser export over 512 KiB is refused like every other oversized request body, with 413 and the problem detail "Request bodies are limited to 524288 bytes".
