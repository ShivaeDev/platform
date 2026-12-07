---
"@shivaedev/build": minor
---

### Added

- `vite build` prerenders an application's marketing pages. When `src/client/prerender.ts` exports `prerender = prerenderPages(...)` from `@shivaedev/react/client/prerender.ts`, the plugin bundles it for Node after the browser bundle is written, then writes each page into a copy of the built `index.html` under `dist/prerendered`, with a `manifest.json`. A marketing page that breaks a rule fails the build and names the route. The bundle imports `effect`, `react` and `react-dom` from the application, so `@shivaedev/build` gains no dependency on `@shivaedev/react`.
