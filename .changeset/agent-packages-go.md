---
"@shivaedev/platform": minor
---

### Breaking

- `@shivaedev/platform`: `@shivaedev/agent`, `@shivaedev/agent-claude-code`, `@shivaedev/agent-codex`, `@shivaedev/agent-opencode`, `@shivaedev/agent-pi` and `@shivaedev/supervisor` are gone, because no app used them. The published versions stay on npm and get no more updates. Call a coding agent through its own SDK, or start it with `startCommand` from `@shivaedev/command`, which stops the child when your scope closes. Remove the six from your pnpm catalog if it lists them.
- `@shivaedev/platform`: the optional peers `@anthropic-ai/claude-agent-sdk`, `@earendil-works/pi-coding-agent` and `@modelcontextprotocol/sdk` are gone. Remove them if you installed them for the agent packages.
