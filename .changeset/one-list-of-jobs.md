---
"@shivaedev/create-app": patch
"@shivaedev/jobs": minor
---

### Added

- `@shivaedev/jobs`: `jobModule` returns a `producer`, which gives the rest of the app the service to enqueue with, for every queue in its list and without their handlers. Write `ports: mailJobs.producer` in the registration instead of `ports: Jobs.layer({ jobs: [SendWelcome] })`.

### Breaking

- `@shivaedev/jobs`: `makePgBoss` takes no list of queue names. Replace `makePgBoss("app/MailJobs", [SendWelcome.name])` with `makePgBoss("app/MailJobs")`. `PgBossQueueNamesError` is gone.

### Changed

- `@shivaedev/jobs`: a job whose queue does not exist is refused with the name of the queue and where to list it, instead of `Error PGBOSS_QUEUE_NOT_FOUND`.
- `@shivaedev/create-app`: the notes example of a new app lists its job once, and `producer.ts` is gone.
