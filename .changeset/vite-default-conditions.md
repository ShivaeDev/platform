---
"@shivaedev/build": patch
---

### Fixed

- `appViteConfig` adds the application's export conditions to Vite's own client conditions, so the browser bundle takes a dependency's `browser` and `module` entries over its default one and an application no longer has to restore Vite's conditions after the call.
- `appTestConfig` adds the application's export conditions to Vite's own server conditions, so a test takes the `module` entry of the application's own subpath imports over its default one.
