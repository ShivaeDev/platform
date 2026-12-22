import { Effect, PubSub, Stream } from "effect";
import { toPgBossError } from "#server/error.ts";
import { inspectionChannel } from "#server/inspectionPlan.ts";
import { localInspectionChanges } from "#server/localInspectionChanges.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { queueSignal } from "#server/queueSignal.ts";

export const changeSignal = Effect.fnUntraced(function* () {
	const { client, schema } = yield* PgBoss;
	const signal = yield* queueSignal;
	const db = client.getDb();
	const listen = db.listen?.bind(db);
	if (listen === undefined) {
		return yield* toPgBossError("inspect", new TypeError("This pg-boss database does not support listen"));
	}
	const local = localInspectionChanges.get(db) ?? (yield* PubSub.unbounded<{ readonly schema: string }>());
	localInspectionChanges.set(db, local);
	yield* Stream.fromSubscription(yield* PubSub.subscribe(local)).pipe(
		Stream.runForEach((changed) =>
			Effect.sync(() => {
				if (changed.schema === schema) {
					signal.changedUnsafe();
				}
			}),
		),
		Effect.forkScoped,
	);
	yield* Effect.acquireRelease(
		Effect.tryPromise({
			catch: (error) => toPgBossError("inspect", error),
			try: () => listen(inspectionChannel(schema), signal.changedUnsafe, signal.changedUnsafe),
		}),
		(listener) => Effect.promise(() => listener.close()),
	);
	return { revision: signal.revision, waitForChange: signal.waitForChange };
});
