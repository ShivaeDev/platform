---
"@shivaedev/admin": minor
"@shivaedev/email": patch
"@shivaedev/jobs": minor
"@shivaedev/webhooks": patch
---

### Breaking

- `@shivaedev/jobs`: `defineQueue` and `defineSchedule` have no `label`. Delete it: the Jobs page writes the name of the queue in words.
- `@shivaedev/admin`: the Jobs page shows a queue under its own name, written in words: `send-reminder` is "Send reminder". Stories that read the old labels there take the new text.

### Changed

- `@shivaedev/jobs`: a connection that PostgreSQL ends is an error line in the log, as every other error of the pg-boss client is; before, it was a debug line.
- `@shivaedev/email`: the queue of the account emails is "Email auth emails" on the Jobs page.
- `@shivaedev/webhooks`: the schedule that removes old receipts is "Webhook receipts retention" on the Jobs page.
