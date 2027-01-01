# Stop and replace a worker

## Let running jobs finish

When a worker process is told to stop, it takes no new jobs and waits up to 65 seconds for the running ones. Then it interrupts them, and those jobs are tried again later.

**Give the process 75 seconds before your hosting kills it,** as `workerService` of the [deploy package](https://github.com/ShivaeDev/platform/tree/main/packages/deploy#readme) does. A web server that also runs the jobs needs 90, because it first finishes its open requests. A process that is killed earlier stops in the middle of a job, which starts again after one to two minutes.

A job that must never be interrupted by a deployment has to end within those 65 seconds, so set its queue's `expireInSeconds` to 60 at most.

A handler can only be interrupted where Effect can interrupt it. A request that ignores the interruption goes on, and its job may meanwhile run a second time.

## Hand over to a new release

When each process [knows its release](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md#jobs-and-releases), only one release works the queues: of those with a running worker, the one that started last.

1. The new worker starts, on a database that is migrated.
2. Workers of the old release finish their running jobs, take no more and log `Workers paused: another release owns the database, or the database is away`. The old release can still enqueue.
3. The new worker waits for them, then logs `Worker ready to take jobs`. This is the line to wait for in a deployment.

When the new worker fails or stops, the old release works the queues again and logs `Workers resumed for database release`. To go back to an old release, start its worker again.

Workers also pause while the database is away, and start again by themselves.

**Nothing compares the payloads of two releases.** A job stored by the old one must still fit the new Schema, and without a known release each may also get jobs that the other one stored.
