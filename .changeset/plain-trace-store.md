---
"@shivaedev/server": patch
---

### Changed

- In a working directory without a `node_modules` folder, each development start now records its traces to a new temporary folder, and the log line at startup names the file. Before, the folder stayed the same across restarts. Set `PLATFORM_TRACE_STORE` to keep one file.
