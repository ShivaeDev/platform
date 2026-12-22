---
"@shivaedev/identity": patch
---

### Fixed

- An app that serves MCP with sign-in starts in development without `PUBLIC_URL`. `betterAuthMount` gives Better Auth the development address `http://127.0.0.1:5173` for calls outside a request.
