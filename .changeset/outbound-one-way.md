---
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: `storyKit` no longer takes `outboundPassthrough`, and `routeOutbound` no longer takes `{ passthrough: true }`. A story with outbound routes never reaches a real outside host. Give each host that the story calls a route to a fake server.
