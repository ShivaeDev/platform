---
"@shivaedev/jobs": minor
"@shivaedev/test-kits": minor
"@shivaedev/webhooks": minor
---

### Breaking

- `jobs`: `enqueue` takes only `id` and `startAfter`. Set retries and `expireInSeconds` under the queue's `queue`, and replace `singletonKey` with the queue's `key`.
- `jobs`: A schedule's `schedule` takes only `tz`. Retries go under `queue`. A schedule that had a `key` keeps its old timetable in the database next to the new one, so give it a new name and list the old one in `retired`.
- `jobs`: `runScheduleNow` needs only the schedule's `name`, and `PgBossNotFoundError` has no `key`.
- `jobs`: `RetryOptions` is gone, use `QueueOptions`. `ScheduleOptions` comes from `@shivaedev/jobs/server/ScheduleOptions.ts`.
- `test-kits`: `trigger` needs only the schedule's `name`. Delete `scheduleOptions` from an object you build by hand.
- `webhooks`: `webhookJob` takes only `id` and `startAfter`, like `enqueue`.
