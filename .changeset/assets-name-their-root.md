---
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: The host's `assets` option takes only the options object, no longer a folder name. Write `assets: { root: "./public" }` instead of `assets: "./public"`.
