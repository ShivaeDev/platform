---
"@shivaedev/test-kits": minor
---

### Added

- `connectedAssistant(baseUrl, person)` from `mcp/assistant.ts` lets a signed-in person connect Claude to the running app and allow it, and then calls the app's tools over HTTP. `assistantAsks(person)` stops at the consent page and gives its path.
