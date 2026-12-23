---
"@shivaedev/create-app": patch
"@shivaedev/jobs": minor
"@shivaedev/server": patch
"@shivaedev/webhooks": patch
---

### Added

- `@shivaedev/jobs`: `jobModule` returns a `producer`, which gives the rest of the app the service to enqueue with, for every queue in its list and without their handlers. Use it as `ports` or `services` of the registration, and delete your own `Jobs.layer({ jobs: [SendWelcome] })`.

### Breaking

- `@shivaedev/jobs`: `jobModule` takes the service itself. Replace `jobModule(Jobs.layer, { jobs: [sendWelcome] })` with `jobModule(Jobs, { jobs: [sendWelcome] })`.
- `@shivaedev/jobs`: `makePgBoss` takes no list of queue names. Replace `makePgBoss("app/MailJobs", [SendWelcome.name])` with `makePgBoss("app/MailJobs")`. `PgBossQueueNamesError` is gone.

### Changed

- `@shivaedev/jobs`: a job whose queue does not exist is refused with the name of the queue and where to list it, instead of `Error PGBOSS_QUEUE_NOT_FOUND`.
- `@shivaedev/create-app`: the notes example of a new app lists its job once, and `producer.ts` is gone.
- `@shivaedev/server`, `@shivaedev/webhooks`: follow the new `makePgBoss` and `jobModule`.
