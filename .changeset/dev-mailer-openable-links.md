---
"@shivaedev/email": patch
---

### Fixed

- The development `Mailer.layer`, which `mailerLayer()` returns outside `NODE_ENV=production`, prints each message's sender, recipient, subject, idempotency key and text body through Effect's `Console` instead of the log. Log redaction masked every query value, so confirm and reset links printed by the development mailer could not be opened. Under `NODE_ENV=production` the layer still writes the redacted `Email` log record. An application with its own development log mailer can switch to `mailerLayer()` from `@shivaedev/email/server/mailerLayer.ts`.
