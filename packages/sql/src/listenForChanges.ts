import { Deferred, Effect, Option, Queue } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlError } from "effect/sql/SqlError";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { decodeKeys, decodeSync, SYNC_PREFIX } from "#notifyPayload.ts";
import type { PostgresChangesOptions } from "#postgresChanges.ts";

export const listenForChanges = Effect.fn("Sql.listenForChanges")(function* ({ channel, client, resync, synced }: PostgresChangesOptions) {
	const reactivity = yield* Reactivity.Reactivity;
	const ready = yield* Deferred.make<void, SqlError>();
	function receive(payload: string) {
		return payload.startsWith(SYNC_PREFIX)
			? Option.match(decodeSync(payload), { onNone: () => Effect.void, onSome: ({ sync }) => synced(sync) })
			: decodeKeys(payload).pipe(
					Effect.flatMap((keys) => Effect.sync(() => reactivity.invalidateUnsafe(keys))),
					Effect.catchCause(() => resync),
				);
	}
	const listening = Effect.gen(function* () {
		const notifications = yield* client.listen(channel);
		// What was announced while nobody listened is lost, so every reader reads again.
		yield* resync;
		yield* Deferred.succeed(ready, undefined);
		return yield* Effect.forever(Effect.flatMap(Queue.take(notifications), ({ payload }) => receive(payload)));
	});
	yield* Effect.scoped(listening).pipe(
		Effect.tapError((error) => Deferred.fail(ready, error)),
		Effect.tapError((error) => Effect.logWarning("PostgreSQL change listener lost; listening again", error)),
		Effect.retry(backoff("1 second", "10 seconds")),
		Effect.forkScoped,
	);
	yield* Deferred.await(ready);
});
