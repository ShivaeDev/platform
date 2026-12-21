---
"@shivaedev/email": minor
"@shivaedev/jobs": minor
---

### Added

- `@shivaedev/jobs`: a queue handler that fails with `PermanentFailure({ reason })` from `server/PermanentFailure.ts` fails its job on the first attempt, without its remaining retries. The job stays listed as failed with the reason, and `retry` runs it again.
- `@shivaedev/email`: a failed attempt's log line and stored failure name Resend's HTTP status and error type, such as `422 validation_error`. `MailerError` carries the error type as `type`.

### Changed

- `@shivaedev/email`: `Mailer.send` can now fail with `PermanentFailure` from `@shivaedev/jobs/server/PermanentFailure.ts`, and a Resend refusal of the email itself no longer arrives as `MailerError`: a 400 or 422 with `validation_error`, `missing_required_field` or `invalid_attachment`, such as a malformed recipient, fails its job on the first attempt. A bad API key, an unverified domain, a 422 about the application's own setup such as `invalid_from_address`, a rate limit, a server error and a network failure keep retrying.
