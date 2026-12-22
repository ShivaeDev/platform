# Stop and replace a worker

## Let running jobs finish

When a worker process is told to stop, it takes no new jobs and waits for the running ones, for `stop.timeout` milliseconds, 30 seconds unless you set it. Then it interrupts them, and those jobs are tried again later.

Choose three times together, each longer than the one before:

1. `expireInSeconds` of your longest queue, for example 60 seconds.
2. `stop: { timeout: 65_000 }` in `pgBossLayer`.
3. The time your hosting waits before it kills the process, for example 75 seconds.

When the third is the shortest, the process is killed in the middle of a job.

A handler can only be interrupted where Effect can interrupt it. A request that ignores the interruption goes on, and its job may meanwhile run a second time.

## Hand over to a new release

With `migrations.release` set on the app host and the worker host of `@shivaedev/server`, only the release that owns the database works its queues:

1. The new release migrates the database and becomes its owner.
2. Workers of the old release log `Workers paused for another database release`, finish their running jobs and take no more. The old release can still enqueue.
3. The new worker waits for them, then logs `Worker ready to take jobs`.

Going back to the old release works the same way, and its workers log `Workers resumed for database release`. Queues in `retired` are deleted only when their release owns the database.

Without `migrations.release`, both releases work the queues for as long as both run, so each may get jobs that the other one stored. Nothing compares the payloads of two releases: a job stored by the old one must still fit the new Schema.

`Worker ready to take jobs` is the line to wait for in a deployment. A process that has started but may not take jobs yet does not write it, and neither does a process that only enqueues.
