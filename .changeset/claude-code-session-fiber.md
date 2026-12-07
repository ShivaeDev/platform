---
"@shivaedev/agent-claude-code": patch
---

### Fixed

- The provider stream is consumed by a fiber in the session's scope, so the transcript repair after the stream ends keeps the caller's services and tracing, and closing the session interrupts the consumer.
