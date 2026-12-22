---
"@shivaedev/server": patch
---

### Changed

- `development` and `runDevelopment` restart the server and the worker about half a second sooner after a saved file, because Node reads the code it compiled before. The compiled code lies in Node's own folder in the system's temporary directory. A `NODE_COMPILE_CACHE` that you set is kept.
