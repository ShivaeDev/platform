import { Effect, Scope } from "effect";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import { registerWorker } from "#server/adapters/registerWorker.ts";
import type { JobRegistration } from "#server/definition.ts";

export const startWorkers = Effect.fnUntraced(function* <R>(jobs: readonly JobRegistration<R>[]) {
	const scope = yield* Scope.fork(yield* Effect.scope, "parallel");
	for (const job of jobs) {
		yield* registerWorker(job).pipe(Effect.provideService(Scope.Scope, scope));
		const { queue } = job;
		if ("cron" in queue) {
			yield* callPgBoss("register", queue.name, (client) =>
				client.schedule(queue.name, queue.cron, null, { ...queue.scheduleOptions, missed: "once" }),
			);
		}
	}
});
