---
"@shivaedev/server": patch
---

### Changed

- server: an exported trace no longer carries the `client.address` of a request that came from the same machine or through the trusted proxy. A visitor's own address was never exported.
