---
"@shivaedev/build": patch
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/build`: When `run` fails with an error class of a package, such as Effect's `NoSuchElementError`, `generate` says how to answer it with a failure of your own. It asked to export a class that is not yours.
- `@shivaedev/react`: `useNow` returns the time of the render. It returned the time of the last tick, so what was saved since then seemed to lie in the future.
