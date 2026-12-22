---
"@shivaedev/server": patch
---

### Fixed

- A crash in an RPC middleware fails only its own call, and the client gets `InternalServerError`, as it does when a handler crashes. The client used to get the crash's name and message, and every other call on the same connection failed with it.
