---
"@shivaedev/react": patch
---

### Fixed

- `sessionRouter` and `SessionApp` no longer stop the app with "Two routes serve …" when a module has a layout route with a path and an index child (`path: "/"`); TanStack serves the pair as one layout over one page, and a second route at the layout's path still stops the app.
