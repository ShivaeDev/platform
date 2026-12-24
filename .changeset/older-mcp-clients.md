---
"@shivaedev/mcp": minor
---

### Added

- Codex and other clients that speak MCP `2025-03-26`, `2025-06-18` or `2025-11-25` can use an app's tools. They signed in and then got a `400`. Such a client works in a session that the next deploy ends: Codex starts a new one by itself, and in a client that does not, people connect again without a new sign-in.
