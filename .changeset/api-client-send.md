---
"@shivaedev/http": minor
---

### Added

- `ApiClient.send(request)` sends a command whose answer carries nothing beyond its status. It ignores the answer's body, fails on a redirect instead of following it, and keeps the client's time budget, `ApiClientError` failures, request log and circuit breaker.
