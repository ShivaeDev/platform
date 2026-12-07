---
"@shivaedev/agent-claude-code": minor
---

### Breaking

- The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.332 to 0.3.333. Install `@anthropic-ai/claude-agent-sdk@0.3.333`. The SDK now sends MCP servers that Claude Code runs or connects to over stdin by default (`mcpServersDelivery: 'initialize'`), which needs Claude Code 2.1.326 or newer. The tool server this package binds runs in process and is not affected. Application code that starts the SDK itself with such servers and an older Claude Code through `pathToClaudeCodeExecutable` sets `mcpServersDelivery: 'argv'` or updates that Claude Code.
