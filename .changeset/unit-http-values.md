---
"@shivaedev/quality": minor
---

### Added

- `tests/story-specs` lets a `.unit` test import the parts of `effect/http` that only describe a request or a response, such as `Headers`, `HttpServerRequest` and `UrlParams`. Modules that send, serve or store, such as `HttpClient` and `HttpRouter`, are still reported.

### Changed

- `quality baseline write --rule <id>` runs only the named rules.
