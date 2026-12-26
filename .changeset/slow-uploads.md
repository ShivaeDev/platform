---
"@shivaedev/server": patch
---

### Fixed

- A large call, such as a message with ten photos, no longer breaks off when its upload takes longer than about seven seconds. While it arrives, the host tells the page every two seconds that it is still there.
- An app with a `maxBodySize` above 16 MiB takes a call that large. Until now 16 MiB was the most, whatever the app allowed.
