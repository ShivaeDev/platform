import { Effect } from "effect";
import type { AppModule } from "#AppModule.ts";
import { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";

function ownerName(module: AppModule): string | undefined {
	return module.name ?? (module.module ?? module.admin?.[0])?.declaration.name;
}

export const moduleQueues = Effect.fnUntraced(function* (modules: readonly AppModule[]) {
	const owners = new Map<string, string | undefined>();
	for (const module of modules) {
		for (const queue of module.queues ?? []) {
			if (owners.has(queue.name)) {
				return yield* new DuplicateModuleQueue({ firstModule: owners.get(queue.name), queue: queue.name, secondModule: ownerName(module) });
			}
			owners.set(queue.name, ownerName(module));
		}
	}
	return modules.flatMap((module) => module.queues ?? []);
});
