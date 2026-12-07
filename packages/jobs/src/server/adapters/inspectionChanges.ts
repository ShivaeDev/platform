import { Effect, PubSub, Stream } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { toPgBossError } from "#server/error.ts";
import { inspectionChannel } from "#server/inspectionPlan.ts";
import { localInspectionChanges } from "#server/localInspectionChanges.ts";
import { queueSignal } from "#server/queueSignal.ts";

export const inspectionChanges = Effect.fnUntraced(function* (client: PgBossClient, schema: string, queue?: string) {
	const signal = yield* queueSignal;
	const db = client.getDb?.();
	const listen = db?.listen?.bind(db);
	if (db === undefined || listen === undefined) {
		return yield* toPgBossError("inspect", new TypeError("This pg-boss client does not support listen"), queue);
	}
	const local = localInspectionChanges.get(db) ?? (yield* PubSub.unbounded<{ readonly queue: string; readonly schema: string }>());
	localInspectionChanges.set(db, local);
	yield* Stream.fromSubscription(yield* PubSub.subscribe(local)).pipe(
		Stream.runForEach((changed) =>
			Effect.sync(() => {
				if (changed.schema === schema && (queue === undefined || changed.queue === queue)) {
					signal.changedUnsafe();
				}
			}),
		),
		Effect.forkScoped,
	);
	yield* Effect.acquireRelease(
		Effect.tryPromise({
			catch: (error) => toPgBossError("inspect", error, queue),
			try: () =>
				listen(
					inspectionChannel(schema),
					(name) => {
						if (queue === undefined || name === queue) {
							signal.changedUnsafe();
						}
					},
					signal.changedUnsafe,
				),
		}),
		(listener) => Effect.promise(() => listener.close()),
	);
	return { revision: signal.revision, waitForChange: signal.waitForChange };
});
