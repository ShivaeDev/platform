# Stop and replace a worker

## Let running jobs finish

When a worker process is told to stop, it takes no new jobs and waits up to 65 seconds for the running ones. Then it interrupts them, and those jobs are tried again later.

Give the process longer than that before your hosting kills it, for example 75 seconds, as `workerService` of the [deploy package](https://github.com/ShivaeDev/platform/tree/main/packages/deploy#readme) does. When your hosting waits less, the process is killed in the middle of a job, which then starts again after one to two minutes.

A job that must never be interrupted by a deployment has to end within those 65 seconds, so set its queue's `expireInSeconds` to 60 at most.

A handler can only be interrupted where Effect can interrupt it. A request that ignores the interruption goes on, and its job may meanwhile run a second time.

## Hand over to a new release

When each process [knows its release](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md#jobs-and-releases), only one release works the queues: of those with a running worker, the one that started last.

1. The new worker starts, on a database that is migrated.
2. Workers of the old release finish their running jobs, take no more and log `Workers paused: another release owns the database, or the database is away`. The old release can still enqueue.
3. The new worker waits for them, then logs `Worker ready to take jobs`.

A new release that never starts a worker takes nothing. When its worker fails or stops, the old release works the queues again about a second later and logs `Workers resumed for database release`. A worker that is killed without a chance to stop holds the others back for about five seconds more.

Going back to the old release works the same way: start its worker again. Queues in `retired` are deleted only when their release works the queues.

Workers also pause when the database is away for more than about two seconds, because another release may take over meanwhile. They start again by themselves when it is back.

Without that, both releases work the queues for as long as both run, so each may get jobs that the other one stored. Nothing compares the payloads of two releases: a job stored by the old one must still fit the new Schema.

`Worker ready to take jobs` is the line to wait for in a deployment. A process that has started but may not take jobs yet does not write it, and neither does a process that only enqueues.
