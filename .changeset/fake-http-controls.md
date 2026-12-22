---
"@shivaedev/test-story": minor
---

### Changed

- When a story fails, `fakeHttpService` names the request that a scripted `drop` or `reset` ended, as in `fake HTTP dropped GET /pulls/7`.

### Breaking

- `fakeHttpService` has no `fault` for a request that already waits. Script the failure first and hold the route: `scriptFault("pull", { kind: "drop" })`, then `hold("pull")`. The request waits and fails when you release it.
- `releaseOnArrival` is gone. Wait for the request with `until(api.received, (request) => request.path === "/token", { name: "token request" })`, then `yield* held.release`.
- `scriptFault` has no `phase`. A scripted failure always replaces the route's `reply`. For a failure after the work is done, do the work in the failure's own reply: `{ kind: "status", reply: (request) => { save(request); return { status: 503 }; } }`.
- A route has no `pages`. Return the page from `reply`, in the format of the API you fake: `reply: ({ query }) => ({ body: pages[Number(query.get("page") ?? "1") - 1] ?? [] })`.
- `fakeHttpService` takes no `tell`. Call `api.narrate(story.tell)` in the kit's `verbs`.
