---
"@shivaedev/server": patch
---

### Changed

- server: a call by post that is larger than `maxBodySize` is answered with status 413 instead of 400.
