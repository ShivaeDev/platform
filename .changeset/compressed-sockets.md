---
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/server`: what the app sends over its WebSocket is compressed for every browser that accepts it, so screens with much data load faster on a slow connection. Each open page takes about 0.5 MB more memory on the server.
