---
"@shivaedev/server": minor
---

### Added

- `hostAssets` serves the marketing pages that `@shivaedev/build` prerenders into `prerendered/`. Each page other than `/` goes to every visitor as `public, no-cache`. At `/`, a request without cookies gets the marketing home with no session lookup. A request with cookies gets the marketing home when the session policy's provider finds no session, and the app shell when it finds one or the auth owner is unavailable. Both answers at `/` carry `Vary: Cookie`, and the `/prerendered/...` paths answer 404.
