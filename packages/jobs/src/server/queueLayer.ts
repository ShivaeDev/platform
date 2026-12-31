import { Context, Effect, Layer } from "effect";
import { ensureQueues } from "#server/adapters/ensureQueues.ts";
import type { JobRegistration, RegisteredQueues } from "#server/definition.ts";
import type { PgBossError, PgBossQueueOptionsError } from "#server/error.ts";
import { maskingLogs } from "#server/maskingLogs.ts";
import { PgBoss } from "#server/PgBoss.ts";

// What a process needs to store jobs, whether or not it runs them.
export function queueLayer<const TJobs extends readonly JobRegistration[]>(
	jobs: TJobs,
): Layer.Layer<RegisteredQueues<TJobs[number]>, PgBossError | PgBossQueueOptionsError, PgBoss>;
export function queueLayer(jobs: readonly JobRegistration[]) {
	return Layer.effectContext(
		Effect.gen(function* () {
			const boss = yield* PgBoss;
			yield* ensureQueues(jobs).pipe(maskingLogs);
			return Context.mergeAll(...jobs.map(({ queue }) => Context.make(queue, boss)));
		}),
	);
}
