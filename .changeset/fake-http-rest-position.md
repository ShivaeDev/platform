---
"@shivaedev/test-story": patch
---

### Fixed

- `@shivaedev/test-story`: `fakeHttpService` refuses a route whose `:name*` rest parameter comes before the last segment when it is acquired, with a message naming the route, instead of serving a route that never matches.
