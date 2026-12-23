---
"@shivaedev/build": patch
---

### Fixed

- `pnpm dev` keeps running when `vite.config.ts` and a server file are saved at the same moment, and the server starts on the new generated client.
