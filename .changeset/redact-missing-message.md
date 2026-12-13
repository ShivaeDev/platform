---
"@shivaedev/errors": patch
---

### Fixed

- Redaction no longer throws on an error whose message, name or stack is missing, such as Effect's `Cause.NoSuchElementError` created without a message. An RPC that fails with one now answers `InternalServerError` and reports the failure.
