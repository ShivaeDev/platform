---
"@shivaedev/test-story": minor
---

### Breaking

- `storyKit` takes no `outbound` map any more. Start `create` with `yield* routeOutbound({ "api.example.com": fake.url })` from `@shivaedev/test-story/server/routeOutbound.ts`, which routes the same requests until the story ends.
