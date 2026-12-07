---
"@shivaedev/agent-opencode": patch
---

### Fixed

- `@shivaedev/agent-opencode`: An event line on OpenCode's event stream longer than 16 MiB now fails the open runs' events with `ProtocolFailure` instead of growing the event buffer without limit.
