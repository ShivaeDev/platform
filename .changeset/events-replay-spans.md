---
"@shivaedev/events": minor
---

### Added

- `catchUp` and `rebuild` run in `Events.catchUp` and `Events.rebuild` spans, beside the existing `Events.append` and `Events.readEvents` spans.

### Changed

- Stored rows decode through `SqlSchema`, and event payloads encode to JSON through `Schema.fromJsonString` before they reach PostgreSQL.
