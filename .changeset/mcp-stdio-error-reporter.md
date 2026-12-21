---
"@shivaedev/mcp": patch
---

### Fixed

- `mcpStdio` writes the redacted cause of a tool's unexpected failure to stderr instead of dropping it, and keeps passing it to any `ErrorReporter` the application provides. Remove an application-installed stderr reporter, which would now print each cause twice.
