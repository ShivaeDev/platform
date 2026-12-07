---
"@shivaedev/test-story": minor
---

### Added

- `screenDriver` takes an optional `history`, any object with `location.href` and `subscribe`, such as TanStack's `createMemoryHistory` result. `navigatedAway(path)` then also completes when the app's router reaches the path on that history, so a story waits for a route change on a memory history the same way it waits for a document redirect. Its timeout names the router's location too.
