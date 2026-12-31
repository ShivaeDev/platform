---
"@shivaedev/jobs": minor
"@shivaedev/server": minor
"@shivaedev/webhooks": minor
"@shivaedev/email": minor
"@shivaedev/push": patch
"@shivaedev/photos": patch
"@shivaedev/feedback": patch
"@shivaedev/admin": minor
"@shivaedev/quality": patch
---

### Breaking

- `@shivaedev/jobs`: A queue stores its own jobs, and an app that enqueues into a queue nobody works no longer compiles. Delete every `makePgBoss` service. `jobs.enqueue(SendWelcome, payload)` becomes `SendWelcome.enqueue(payload)`, `jobs.retry(SendWelcome, id)` becomes `SendWelcome.retry(id)` and `jobs.runScheduleNow(RemoveDrafts)` becomes `RemoveDrafts.runNow`. A service that lists `requires: [Jobs]` lists the queue instead: `requires: [SendWelcome]`. Where a story starts the jobs by itself, `Jobs.layer({ jobs })` becomes `workerLayer(jobs).pipe(Layer.provideMerge(queueLayer(jobs)))`. A helper that takes any queue types it as `JobQueue` instead of `QueueDefinition`.
- `@shivaedev/server`: A registration has one list, `jobs: [sendWelcome, removeDrafts]`, in place of `jobModule` and its `producer`, `queues` and `workers`. The names of removed queues go under `retiredJobs`. `queues` and `workers` are gone. A Layer that only the worker starts goes into the `jobs.services` of the app's description.
- `@shivaedev/webhooks`: `webhookJob` and the route's `jobs` option are gone. An event returns what the queue's `enqueue` gives: `[IndexIssue.enqueue({ number })]`.
- `@shivaedev/email`: `defineEmailQueue` takes the queue's `name` as before and returns the queue itself as `queue`, in place of the `Jobs` service. Its `registration` stays all the wiring.
- `@shivaedev/admin`: The Jobs page shows the jobs of every registration, so nothing lists queues for it.

### Changed

- `@shivaedev/push`: The registration uses the new `jobs` list. An app that lists or spreads it changes nothing.
- `@shivaedev/photos`: `photos()` returns `jobs` in place of `queues` and `workers`. An app that lists or spreads it changes nothing.
- `@shivaedev/feedback`: `feedback(auth)` returns `jobs` in place of `queues` and `workers`. An app that lists it changes nothing.

### Quality rules

- `@shivaedev/quality`: `effect/service-parameters` accepts a function that takes a queue.
