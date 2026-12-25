---
"@shivaedev/admin": minor
"@shivaedev/errors": patch
"@shivaedev/feedback": minor
"@shivaedev/jobs": minor
"@shivaedev/server": patch
---

### Added

- `@shivaedev/admin`: A tap on a queue under "Jobs that need attention" opens that queue, and Jobs opens on the first queue with a failed job.
- `@shivaedev/admin`: The list of failed jobs shows when each job failed and the innermost cause. The detail of a job scrolls into view when it opens.
- `@shivaedev/feedback`: **Done** takes a message off the inbox and keeps it for the person's data export. `pnpm migrate` adds the column `done_at` to the `feedback` table.
- `@shivaedev/feedback`: The address in the inbox opens a mail that quotes what the person wrote.
- `@shivaedev/jobs`: The failure of a job carries `rootCause`, the message of the innermost cause, when an error wraps another. It is masked like `message`.

### Changed

- `@shivaedev/admin`: Errors shows the innermost cause first, then the app's own stack frames, and folds the rest away under "Everything". The Jobs page says "Kept copies", "Contents" and "Tries" instead of "Dead-lettered", "Payload" and "Retry count / limit".
- `@shivaedev/admin`: The lists of what people use name the area first, as in "Notes, create".
- `@shivaedev/jobs`: `deadLetteredCount` counts only the jobs whose original is gone and of which a copy is left, so a failed job counts once, in `failedCount`.
- `@shivaedev/server`: The stored reason of an error starts with the innermost cause, followed by the errors that wrap it.

### Fixed

- `@shivaedev/errors`: A sensitive field called `name` no longer masks the name of an error or the functions, files and lines of its stack in logs and on the Errors page. The message stays masked.
- `@shivaedev/jobs`: The health of a queue counts the jobs as they are now, so a new failure and a successful retry show at once.
