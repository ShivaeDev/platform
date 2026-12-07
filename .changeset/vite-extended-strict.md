---
"@shivaedev/build": patch
---

### Changed

- `@shivaedev/build`: `appViteConfig`'s dev server sets Vite 8.4's `server.fs.strict: "extended"`, so it also refuses a module that a plugin resolves to a file outside Vite's allowed paths. An application whose plugin loads such a file adds its folder to `server.fs.allow` in its own `vite.config.ts`.
