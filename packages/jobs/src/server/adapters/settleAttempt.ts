import { Effect, Exit } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { deferredAttempt } from "#server/deferral.ts";
import { toPgBossError } from "#server/error.ts";
import { failureOutput } from "#server/failureOutput.ts";
import { giveUpRetries } from "#server/giveUpRetries.ts";
import { isPermanent } from "#server/isPermanent.ts";
import type { WorkerJob } from "#server/job.ts";

export interface Settle {
	readonly complete: PgBossClient["complete"];
	readonly fail: PgBossClient["fail"];
	readonly giveUp: (job: WorkerJob<unknown>) => Promise<unknown>;
}

export function settleAttempt(settle: Settle, name: string, job: WorkerJob<unknown>, exit: Exit.Exit<unknown, unknown>) {
	function write(run: () => Promise<unknown>) {
		return Effect.tryPromise({ catch: (error) => toPgBossError("settle", error, name), try: run });
	}
	if (Exit.isSuccess(exit)) {
		return exit.value === deferredAttempt ? Effect.void : write(() => settle.complete(name, job));
	}
	return (isPermanent(exit.cause) ? write(() => settle.giveUp(job)) : Effect.void).pipe(
		Effect.andThen(write(() => settle.fail(name, job, failureOutput(exit.cause)))),
	);
}

export function settling(client: PgBossClient, schema: string): Settle {
	return { complete: client.complete.bind(client), fail: client.fail.bind(client), giveUp: giveUpRetries(client.getDb(), schema) };
}
