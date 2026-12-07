---
"@shivaedev/jobs": minor
---

### Added

- A schedule definition accepts pg-boss's `precision` in its `schedule` options. With `schedule: { precision: "second" }`, pg-boss sends a job for every second that the cron expression's seconds field names, such as every five seconds for `*/5 * * * * *`. Without it, a schedule still sends at most one job a minute.
