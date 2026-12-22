---
"@shivaedev/jobs": patch
---

### Changed

- `@shivaedev/jobs`: a job is tried ten times instead of four when its queue or schedule sets no `retryLimit`. The waits still start at one to two seconds and double, so a job now survives an outage of about ten minutes; before, it was lost after 7 to 14 seconds. An existing queue takes the new default at its next start, for jobs enqueued after it. A job that always fails reaches the dead-letter queue after 8 to 17 minutes. A queue that sets `retryDelay` without `retryLimit` multiplies these waits by its delay, so set both there. Fail with `PermanentFailure` when another attempt cannot help.
- `@shivaedev/jobs`: an attempt that fails or reaches its deadline is logged as a warning while the job has retries left, and as an error only when it was the last one or failed with `PermanentFailure`. An alert on error lines now fires once for each job that needs someone, and no longer on the first failed attempt.
