---
"@shivaedev/build": patch
---

### Fixed

- `appViteConfig` resolves browser imports with the application's export conditions and Vite's own client conditions (`module`, `browser`, `development|production`), so an application no longer has to restore Vite's conditions after the call.
