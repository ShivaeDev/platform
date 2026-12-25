---
"@shivaedev/test-kits": patch
---

### Fixed

- `connectedAssistant` answers in a DOM story while the person's page is open. Its calls went through the page and brought the person's session cookie, so the endpoint refused them with `MCP HTTP status 401`.
