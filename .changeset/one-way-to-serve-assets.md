---
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: `hostAssets` and its module are gone. Take `hostAssets({ root: "dist", spa: true })` out of `routes` and give the host the same options as `assets: { root: "dist", spa: true }`. With a deferred `application`, `assets` goes beside `routes` in what it returns.
