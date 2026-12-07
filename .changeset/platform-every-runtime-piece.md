---
"@shivaedev/create-app": patch
"@shivaedev/platform": minor
---

### Added

- `@shivaedev/platform`: depends on `@shivaedev/agent`, `@shivaedev/agent-claude-code`, `@shivaedev/agent-codex`, `@shivaedev/agent-opencode`, `@shivaedev/agent-pi`, `@shivaedev/discord`, `@shivaedev/events`, `@shivaedev/reconciler` and `@shivaedev/supervisor`, so it carries every runtime piece of the framework. An application on platform imports them without listing them; remove any of them from its own dependencies. Platform forwards their provider SDKs `@anthropic-ai/claude-agent-sdk`, `@modelcontextprotocol/sdk` and `@earendil-works/pi-coding-agent` as optional peers.

### Changed

- `@shivaedev/create-app`: generated apps pin the runtime pieces that platform now carries.
