import { Clock, Effect } from "effect";
import type { JobResult, JobWithMetadata } from "pg-boss";
import { DeadlineReached } from "#server/DeadlineReached.ts";
import { failureLogged } from "#server/failureLogged.ts";
import { failureOutput } from "#server/failureOutput.ts";
import { isPermanent } from "#server/isPermanent.ts";

export function attemptHandler<R>(name: string, run: (job: JobWithMetadata<unknown>) => Effect.Effect<unknown, unknown, R>) {
	return (job: JobWithMetadata<unknown>): Effect.Effect<JobResult, never, R> =>
		run(job).pipe(
			Effect.raceFirst(claimLost(job)),
			Effect.timeoutOrElse({
				duration: job.expireInSeconds * 1000,
				orElse: () => Effect.fail(new DeadlineReached({ seconds: job.expireInSeconds })),
			}),
			Effect.matchCauseEffect({
				onFailure: (cause) =>
					Effect.as(failureLogged(name, job, cause), {
						id: job.id,
						output: failureOutput(cause),
						status: isPermanent(cause) ? "deadletter" : "failed",
					}),
				onSuccess: () => Effect.succeed({ id: job.id, status: "completed" }),
			}),
		);
}

// Without the database for a minute, a job counts as abandoned and starts again elsewhere, so the attempt here ends as soon as it hears of that.
// pg-boss ends it the same way at its own deadline, often a moment before the one here, and never says why.
const claimLost = Effect.fnUntraced(function* ({ expireInSeconds, signal }: JobWithMetadata<unknown>) {
	const started = yield* Clock.currentTimeMillis;
	const reason = yield* Effect.callback<unknown>((resume) => {
		function lost() {
			resume(Effect.succeed(signal.reason));
		}
		signal.addEventListener("abort", lost, { once: true });
		return Effect.sync(() => signal.removeEventListener("abort", lost));
	});
	const seconds = Math.round(((yield* Clock.currentTimeMillis) - started) / 1000);
	return yield* Effect.fail(seconds < expireInSeconds ? reason : new DeadlineReached({ seconds: expireInSeconds }));
});
