---
"@shivaedev/admin": patch
"@shivaedev/jobs": minor
"@shivaedev/test-kits": minor
"@shivaedev/webhooks": minor
---

### Breaking

- `jobs.enqueue` and `webhookJob` take only `id` and `startAfter`. Set retries and `expireInSeconds` under the queue's `queue`, and replace `singletonKey` with the queue's `key`.
- A schedule's `schedule` takes only `tz`. Retries go under `queue`. A schedule that had a `key` keeps its old timetable in the database next to the new one, so give it a new name and list the old one in `retired`.
- `runScheduleNow` and the test kit's `trigger` need only the schedule's name. Delete `scheduleOptions` from an object you build by hand. `PgBossNotFoundError` has no `key`.
- `RetryOptions` is gone, use `QueueOptions`. `ScheduleOptions` comes from `@shivaedev/jobs/server/ScheduleOptions.ts`.
