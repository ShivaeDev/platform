import { Cause, Schema } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { giveUpRetries } from "#server/adapters/giveUpRetries.ts";
import { failureOutput } from "#server/failureOutput.ts";
import type { WorkerJob } from "#server/job.ts";
import { PermanentFailure } from "#server/PermanentFailure.ts";

export function failAttempt(client: PgBossClient, schema: string, fail: NonNullable<PgBossClient["fail"]>) {
	return async (name: string, job: WorkerJob<unknown>, cause: Cause.Cause<unknown>) => {
		if (Schema.is(PermanentFailure)(Cause.squash(cause))) {
			await giveUpRetries(client, schema, job);
		}
		return fail(name, job, failureOutput(cause));
	};
}
