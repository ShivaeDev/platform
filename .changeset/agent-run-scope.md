---
"@shivaedev/agent-claude-code": patch
---

### Changed

- `@shivaedev/agent-claude-code`: Keep a run's scope open until you have read its events and transcript; once the scope closes, reads on its receipt fail with `ProtocolFailure` while its acknowledgement stays reconcilable.
