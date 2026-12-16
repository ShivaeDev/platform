---
"@shivaedev/identity": patch
---

### Fixed

- A session lookup that is cancelled while the server shuts down ends as cancelled. Better Auth no longer logs it as an `INTERNAL_SERVER_ERROR` with "Pinned connection was released". A query that fails before the cancellation is still logged, also when the server shuts down right after it.
