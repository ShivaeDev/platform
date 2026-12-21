import { Cause, Effect, Exit, Schema } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { deferredAttempt } from "#server/deferral.ts";
import { toPgBossError } from "#server/error.ts";
import { failureOutput } from "#server/failureOutput.ts";
import { giveUpRetries } from "#server/giveUpRetries.ts";
import type { WorkerJob } from "#server/job.ts";
import { PermanentFailure } from "#server/PermanentFailure.ts";

export interface Settle {
	readonly complete: NonNullable<PgBossClient["complete"]>;
	readonly fail: NonNullable<PgBossClient["fail"]>;
	readonly giveUp: ((job: WorkerJob<unknown>) => Promise<unknown>) | undefined;
}

// A permanent failure that cannot give up its retries still fails the attempt, so the job retries as before instead of staying active.
function permanently(settle: Settle, name: string, job: WorkerJob<unknown>) {
	const { giveUp } = settle;
	return giveUp === undefined
		? Effect.logError("This pg-boss client offers no getDb, so a PermanentFailure retries like any failure")
		: Effect.tryPromise({ catch: (error) => toPgBossError("settle", error, name), try: () => giveUp(job) }).pipe(Effect.catch(Effect.logError));
}

export function settleAttempt(settle: Settle, name: string, job: WorkerJob<unknown>, exit: Exit.Exit<unknown, unknown>) {
	if (Exit.isSuccess(exit)) {
		return exit.value === deferredAttempt
			? Effect.void
			: Effect.tryPromise({ catch: (error) => toPgBossError("settle", error, name), try: () => settle.complete(name, job) });
	}
	const permanent = Schema.is(PermanentFailure)(Cause.squash(exit.cause));
	return (permanent ? permanently(settle, name, job) : Effect.void).pipe(
		Effect.andThen(
			Effect.tryPromise({ catch: (error) => toPgBossError("settle", error, name), try: () => settle.fail(name, job, failureOutput(exit.cause)) }),
		),
	);
}

export function settling(
	client: PgBossClient,
	schema: string,
	complete: NonNullable<PgBossClient["complete"]>,
	fail: NonNullable<PgBossClient["fail"]>,
): Settle {
	return { complete, fail, giveUp: client.getDb === undefined ? undefined : giveUpRetries(client.getDb(), schema) };
}
