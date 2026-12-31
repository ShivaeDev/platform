---
"@shivaedev/identity": minor
---

### Breaking

- `loopbackOnly` is gone from `server/adapters/local.ts`, because no application used it. For a page that only this machine may open, check `localTransport()` with the request.
