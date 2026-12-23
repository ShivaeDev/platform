import type { JobRegistration, QueueDefinition, QueueWorker, ScheduledWorker } from "#server/definition.ts";
import { queueOf } from "#server/queueOf.ts";
import type { PgBossDefinition, PgBossLayerOptions } from "#server/service.ts";

export function jobModule<TIdentifier extends string, const TJobs extends readonly JobRegistration[]>(
	layer: PgBossDefinition<TIdentifier>["layer"],
	options: PgBossLayerOptions<TJobs>,
) {
	return {
		producer: layer({ jobs: options.jobs.map(queueOf).filter((queue) => queue._tag === "QueueDefinition") }),
		queues: moduleQueues(options.jobs),
		workers: layer(options),
	};
}

type ModuleQueue<TJob extends JobRegistration> = TJob extends QueueDefinition
	? TJob
	: TJob extends QueueWorker
		? TJob["queue"]
		: TJob extends ScheduledWorker
			? TJob["schedule"]
			: never;

function moduleQueues<const TJobs extends readonly JobRegistration[]>(jobs: TJobs): ModuleQueue<TJobs[number]>[];
function moduleQueues(jobs: readonly JobRegistration[]) {
	return jobs.map(queueOf);
}
