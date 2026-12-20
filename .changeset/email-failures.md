---
"@shivaedev/email": minor
"@shivaedev/jobs": minor
---

### Added

- `@shivaedev/jobs`: a queue handler that fails with `PermanentFailure({ reason })` from `server/PermanentFailure.ts` fails its job on the first attempt, without its remaining retries. The job stays listed as failed with the reason, and `retry` runs it again.
- `@shivaedev/email`: a failed attempt's log line and stored failure name Resend's HTTP status and error type, such as `422 validation_error`. `MailerError` carries the error type as `type`.

### Changed

- `@shivaedev/email`: an email that Resend refuses with 422, such as one with a malformed recipient, fails on its first attempt with `PermanentFailure`. A bad API key, an unverified domain, a rate limit, a server error and a network failure keep retrying.
