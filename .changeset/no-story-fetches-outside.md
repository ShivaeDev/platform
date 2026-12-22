---
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: A story that fetches an outside host now fails in every kit, also when the kit routes nothing. The failure names the address. Start a `fakeHttpService` for the host in the kit's `create` and route the host to it with `routeOutbound`. Requests to the machine itself still work.
