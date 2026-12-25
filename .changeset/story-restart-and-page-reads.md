---
"@shivaedev/test-story": minor
---

### Breaking

- `story.restart` is gone. A story that needs a second start builds it in its kit, as the visitor's `follow` does for a host that started again.
- `browserReads` gives back `protocol`, `subscriptions` and `waitForSubscriptions` only. In place of `reads`, `readCount`, `hints` and `watchHints`, expect what the page shows after `sync()`, or watch a stream with `watchHints` from `@shivaedev/test-kits/contract/testing.ts`.
