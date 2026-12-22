---
"@shivaedev/contract": minor
---

### Breaking

- A client waits for the confirmation of its commands from every host. It no longer treats a host that sends no `Syncing` frame as one that confirms nothing. Hosts of `@shivaedev/server` and `layerLiveMemoryProtocol` confirm already. A `$changes` handler that you write yourself, such as a mocked socket in a test, sends `{ "_tag": "Syncing" }` before its first result and `{ "_tag": "Synced", "ids": [n] }` once the results of command `n` are sent, and it answers `platform.liveSync.request` the same way.

### Fixed

- A command is no longer `reflected` too early when the connection is lost while the page catches up. It stays `accepted` until the reopened live queries show its change.
