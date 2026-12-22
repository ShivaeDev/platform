---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `heldReplies(protocol)` from `contract/heldReplies.ts` holds the reply to a named command, query or live stream until the story delivers it, while the host commits and everything else passes. `connectionActivity(app, network.activity)` lets a screen settle meanwhile, so an app needs no own `holding` flag or socket gate.
