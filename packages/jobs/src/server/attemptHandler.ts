import { type Cause, Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { DeadlineReached } from "#server/DeadlineReached.ts";
import { toPgBossError } from "#server/error.ts";
import { failureLogged } from "#server/failureLogged.ts";
import { failureOutput } from "#server/failureOutput.ts";
import { giveUpRetries } from "#server/giveUpRetries.ts";
import { isPermanent } from "#server/isPermanent.ts";
import type { WorkerJob } from "#server/job.ts";

// pg-boss completes the job of a handler that returns, and fails it with the value that a handler rejects with.
export function attemptHandler<R>(
	client: PgBossClient,
	name: string,
	schema: string,
	run: (job: WorkerJob<unknown>) => Effect.Effect<unknown, unknown, R>,
) {
	const giveUp = giveUpRetries(client.getDb(), schema);
	const failed = Effect.fnUntraced(function* (job: WorkerJob<unknown>, cause: Cause.Cause<unknown>) {
		yield* failureLogged(name, job, cause);
		if (isPermanent(cause)) {
			yield* Effect.tryPromise({ catch: (error) => toPgBossError("settle", error, name), try: () => giveUp(job) });
		}
		return yield* Effect.fail(failureOutput(cause));
	});
	return (job: WorkerJob<unknown>) =>
		run(job).pipe(
			Effect.raceFirst(claimLost(job.signal)),
			Effect.timeoutOrElse({
				duration: job.expireInSeconds * 1000,
				orElse: () => Effect.fail(new DeadlineReached({ seconds: job.expireInSeconds })),
			}),
			Effect.asVoid,
			Effect.catchCause((cause) => failed(job, cause)),
		);
}

// Without the database for a minute, a job counts as abandoned and starts again elsewhere, so the attempt here ends as soon as it hears of that.
function claimLost(signal: AbortSignal) {
	return Effect.callback<never, unknown>((resume) => {
		function lost() {
			resume(Effect.fail(signal.reason));
		}
		signal.addEventListener("abort", lost, { once: true });
		return Effect.sync(() => signal.removeEventListener("abort", lost));
	});
}
