---
"@shivaedev/admin": minor
"@shivaedev/mcp": patch
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/admin`: An assistant that an admin connects can read the app's errors and failed jobs. Add `...adminTools` from `@shivaedev/admin/server/adminTools.ts` to the `audiences` of your MCP endpoint. The tools need `ReadErrors` and `ReadJobs`, only read, and do not exist for anybody else.

### Fixed

- `@shivaedev/mcp`: Two audiences whose tools use different services compile in one `audiences` list.
- `@shivaedev/test-kits`: `aiClient` takes a list of audiences whose tools use different services.
