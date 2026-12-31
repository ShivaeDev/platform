---
"@shivaedev/email": minor
---

### Added

- `@shivaedev/email`: An app can go online before it has a Resend account. While `RESEND_API_KEY` and `EMAIL_FROM` are both missing or empty, the worker runs, and each mail fails on the Jobs page and says what to set. With only one of them missing, the worker still stops at its start.
