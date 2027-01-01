# @shivaedev/discord

This package owns the pacing of a bot's REST calls and the recovery of its gateway session. Channel choices, message rendering, authorization policy and MCP tool definitions belong to applications.

When goals conflict, Effect's scopes, interruption and clocks come first, then Discord's rate limits and session rules, then a small public surface. Keep HTTP on `@shivaedev/http` and sockets behind the native transport port. REST-only consumers should not start a gateway. The fake Discord lives in test-kits, never here.
