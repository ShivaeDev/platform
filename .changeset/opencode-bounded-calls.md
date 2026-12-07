---
"@shivaedev/agent-opencode": patch
---

### Fixed

- `@shivaedev/agent-opencode`: A request to the OpenCode server that has no answer within 60 seconds now fails typed instead of hanging, and an answer larger than 8 MiB fails typed instead of being read into memory without limit. A model listing fails with `BackendUnavailable` and `ProtocolFailure` respectively.
