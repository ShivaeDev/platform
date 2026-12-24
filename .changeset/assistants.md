---
"@shivaedev/admin": minor
"@shivaedev/mcp": minor
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/admin`: An assistant that an admin connects can read the app's errors and failed jobs. Add `...adminTools` from `@shivaedev/admin/server/adminTools.ts` to the `audiences` of your MCP endpoint. The tools need `ReadErrors` and `ReadJobs`, only read, and do not exist for anybody else.
- `@shivaedev/mcp`: A ready page at `/connected-apps` gives people the address to add to their assistant and lists the programs they connected, each with Disconnect. Add `connectedAppsPage({ app })` from `@shivaedev/mcp/client/connectedAppsPage.ts` to your client modules, and delete a page of your own that does this.

### Fixed

- `@shivaedev/mcp`: Two audiences whose tools use different services compile in one `audiences` list.
- `@shivaedev/test-kits`: `aiClient` takes a list of audiences whose tools use different services.
