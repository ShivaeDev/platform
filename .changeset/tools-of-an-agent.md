---
"@shivaedev/chat": patch
"@shivaedev/quality": patch
---

### Fixed

- `@shivaedev/quality`: A file that makes an agent with `AgUiServer.agent` may call the native `toLayer` of its toolkit, as a file that asks a `LanguageModel` already may.
- `@shivaedev/chat`: The guide says how a page reads what its agent is doing, which is `queries: () => ({ guide: Guide.atom })`.
