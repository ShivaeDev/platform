import type { JobsEntry } from "@shivaedev/admin/jobs/entry.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { foundationRegistration } from "#server/admin/foundationRegistration.ts";
import { foundationWorker } from "#server/foundationWorker.ts";

export function serverRegistration<const TModules extends readonly AppModule[]>(modules: TModules) {
	const queues = foundationWorker.queues;
	const foundation = foundationRegistration(...queues, ...featureQueues(modules));
	return {
		admin: foundation.admin,
		migrations: { ...migrationsIn(import.meta.dirname), components: [pgBossSchema()] },
		ports: memoryStore,
		queues,
		services: foundation.services,
		workers: foundationWorker.workers,
	} satisfies AppModule;
}

type FeatureQueue<TModule> = TModule extends { readonly queues: readonly (infer TQueue extends JobsEntry)[] } ? TQueue : never;

function featureQueues<const TModules extends readonly AppModule[]>(modules: TModules): FeatureQueue<TModules[number]>[];
function featureQueues(modules: readonly AppModule[]) {
	return modules.flatMap((module) => module.queues ?? []);
}
