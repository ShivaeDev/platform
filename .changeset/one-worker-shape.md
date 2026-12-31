---
"@shivaedev/jobs": minor
"@shivaedev/server": patch
---

### Breaking

- `@shivaedev/jobs`: `QueueWorker` and `ScheduledWorker` are one type, `JobRegistration`: a `queue`, and `run`, which does one stored job. Write `JobRegistration` where you named either.
- `@shivaedev/jobs`: The job that a handler gets has no `signal`. The handler is interrupted when its time is up or its job was given to another worker, so use the signal that `Effect.tryPromise` passes to your call.
