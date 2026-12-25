---
"@shivaedev/jobs": minor
"@shivaedev/test-kits": minor
"@shivaedev/webhooks": minor
---

### Breaking

- `@shivaedev/jobs`: `enqueue` takes only `id` and `startAfter`. Set retries and `expireInSeconds` under the queue's `queue`, and delete `singletonKey`: a queue with a `policy` names its `key` instead, and jobs already waiting under the old key do not hold back new ones.
- `@shivaedev/jobs`: A schedule's `schedule` takes only `tz`. Retries go under `queue`. A schedule that had a `key` keeps its old timetable in the database next to the new one, so give it a new name and list the old one and its `-dlq` in `retired`.
- `@shivaedev/jobs`: `runScheduleNow` needs only the schedule's `name`, and `PgBossNotFoundError` has no `key`.
- `@shivaedev/jobs`: `RetryOptions` is gone, use `QueueOptions`. `ScheduleOptions` comes from `@shivaedev/jobs/server/ScheduleOptions.ts`.
- `@shivaedev/test-kits`: `trigger` needs only the schedule's `name`. Delete `scheduleOptions` from an object you build by hand.
- `@shivaedev/webhooks`: `webhookJob` takes only `id` and `startAfter`, like `enqueue`.
