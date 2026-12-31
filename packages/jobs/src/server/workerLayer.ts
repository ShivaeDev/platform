import { Effect, Layer } from "effect";
import { registerReleasedJobs } from "#server/adapters/registerReleasedJobs.ts";
import type { JobRegistration, RegisteredQueues, RegistrationRequirements } from "#server/definition.ts";
import type { PgBossError, PgBossQueueOptionsError } from "#server/error.ts";
import { maskingLogs } from "#server/maskingLogs.ts";
import { PgBoss } from "#server/PgBoss.ts";

export interface WorkerLayerOptions {
	readonly retired?: readonly string[];
}

export function workerLayer<const TJobs extends readonly JobRegistration[]>(
	jobs: TJobs,
	options?: WorkerLayerOptions,
): Layer.Layer<never, PgBossError | PgBossQueueOptionsError, PgBoss | RegisteredQueues<TJobs[number]> | RegistrationRequirements<TJobs[number]>>;
export function workerLayer<R>(jobs: readonly JobRegistration<R>[], { retired = [] }: WorkerLayerOptions = {}) {
	return Layer.effectDiscard(Effect.flatMap(PgBoss, ({ client, schema }) => registerReleasedJobs(client, jobs, schema, retired)).pipe(maskingLogs));
}
