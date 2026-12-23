---
"@shivaedev/admin": minor
"@shivaedev/server": minor
"@shivaedev/email": minor
"@shivaedev/identity": patch
"@shivaedev/jobs": patch
---

### Added

- `@shivaedev/admin`: An Errors page at `/admin/errors` lists what fails in the app, with how often, when first and last, and the latest reason. Give `ReadErrors` from `@shivaedev/admin/permissions.ts` to the roles that may see it. **Repaired** takes an error off the page.
- `@shivaedev/server`: An app whose `auth` has roles records every line logged at Error or above in the table `app_errors`. Run your migrate step once with the new version; it creates the table, and the web server does not start without it. Five minutes after a new error, everybody whose role has `ReadErrors` gets one mail about it, when `jobs.services` has the `Mailer` of `@shivaedev/email`.
- `@shivaedev/email`: `emailSender` from `@shivaedev/email/server/emailSender.ts` is the sender of the app's mails, `EMAIL_FROM` with its default for development.

### Changed

- `@shivaedev/admin`: `/admin` opens on Errors, instead of Jobs, for everybody whose role has `errors.read`.
- `@shivaedev/identity`: The log line `RPC defect` carries the redacted cause. The annotation `rpc.defect` is gone; read the cause of the line instead.
- `@shivaedev/jobs`: Every line that a job's own code logs carries `job.queue` and `job.id`.
