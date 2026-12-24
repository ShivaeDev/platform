---
"@shivaedev/email": minor
"@shivaedev/feedback": minor
"@shivaedev/server": patch
"@shivaedev/test-kits": patch
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/email`: The function given to `defineEmailQueue` returns a letter instead of a finished email: `to`, `subject`, `lines`, `action` with a `label` and a `path`, and optionally `footer` and `replyTo`. Delete your sender, your full links, your escaping and both the text and the HTML version, and pass your HTML frame as `layout` beside `name`.
- `@shivaedev/email`: `defineEmailQueue` returns `registration` in place of `producerLayer`, `workerLayer` and `worker`. Export it `satisfies AppModule` from any source file and delete the queue from your module's `queues`, `services` and `workers`. A service of your module that needs the queue's `Jobs` when it is built takes `registration.services`.
- `@shivaedev/email`: `AuthEmailLayout` and `AuthEmailLayoutParts` are now `EmailLayout` and `EmailLayoutParts` from `@shivaedev/email/server/letter.ts`.
- `@shivaedev/email`: A deployed worker with `mailerLayer()` needs `PUBLIC_URL`, as the web server does, and does not start without it.

### Added

- `@shivaedev/email`: `replyTo` on an email names who gets the answer when somebody presses Reply.
- `@shivaedev/feedback`: Reply to a feedback mail and your answer goes to the person who wrote.

### Changed

- `@shivaedev/feedback`: The feedback mail is written by the same letter as every other mail.
- `@shivaedev/server`: The error mail is written by the same letter as every other mail. Its list has dashes in place of bullets.
- `@shivaedev/test-kits`: The email inbox shows the `replyTo` of a received email.

### Fixed

- `@shivaedev/create-app`: The worker of a new app on Railway gets `PUBLIC_URL`, so its error and feedback mails can link to the app.
