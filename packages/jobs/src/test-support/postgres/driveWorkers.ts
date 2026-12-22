import { Effect } from "effect";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";

export function wakeWorkers(engine: DatabaseEngine, queue?: string) {
	for (const { client } of engine.runtimes.values()) {
		for (const worker of client.getWipData?.() ?? []) {
			if (queue === undefined || worker.name === queue) {
				client.notifyWorker?.(worker.id);
			}
		}
	}
}

export function driveWorkers<A, E, R>(engine: DatabaseEngine, wait: Effect.Effect<A, E, R>) {
	function poll() {
		wakeWorkers(engine);
	}
	return Effect.acquireUseRelease(
		Effect.sync(() => {
			engine.work.changed.add(poll);
			poll();
		}),
		() => wait,
		() => Effect.sync(() => engine.work.changed.delete(poll)),
	);
}
