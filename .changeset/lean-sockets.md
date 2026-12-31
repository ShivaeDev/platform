---
"@shivaedev/server": patch
---

### Changed

- An open page costs the web server half the memory, 215 KB instead of 422 KB with the starter's list of 20 notes. The server no longer keeps a compressor for each page while nothing is sent.
