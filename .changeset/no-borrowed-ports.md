---
"@shivaedev/quality": minor
---

### Added

- `tests/raw-servers` also reports `Effect.scoped(loopbackServer(...))` in test-support, which closes a server only to learn a free port. Something else can take that port before the test uses it. Let the server under test listen on port 0 and read its address once it listens.
