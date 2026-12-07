---
"@shivaedev/agent-claude-code": minor
"@shivaedev/agent-pi": minor
---

### Breaking

- `@shivaedev/agent-claude-code`: The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.325 to 0.3.332. Install `@anthropic-ai/claude-agent-sdk@0.3.332`. In auto mode, input queued while a turn runs now counts as the person's own message in every environment, including where Claude Code fetches no feature flags. Application code that calls the SDK's `Query.setPermissionMode()` itself now gets `{ mode }` or `undefined` back instead of `void`.
- `@shivaedev/agent-pi`: The `@earendil-works/pi-coding-agent` peer moves from 1.5.2 to 1.7.0. Install `@earendil-works/pi-coding-agent@1.7.0`.
