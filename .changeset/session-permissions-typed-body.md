---
"@shivaedev/identity": patch
---

### Changed

- `sessionPermissions` reads the provider's session reply through Effect's `HttpClientResponse.schemaBodyJson`, so a reply that is not JSON fails with `HttpClientError` instead of `Cause.UnknownError`. Its error type is now `HttpClientError | SchemaError | Forbidden`. Mounted auth routes still answer such a reply with 503 Authentication is temporarily unavailable.
