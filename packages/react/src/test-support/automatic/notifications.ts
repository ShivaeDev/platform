import * as PgClient from "@effect/sql-pg/PgClient";
import { Config, Deferred, Effect, Queue, Redacted } from "effect";
import { Digest } from "effect/crypto";
import { defaultChangesChannel } from "@shivaedev/server/defaultChangesChannel.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";

export const notifications = Effect.gen(function* () {
	const database = yield* PostgresTestDatabase;
	const name = yield* Config.String("APP_NAME").pipe(Config.withDefault(new URL(Redacted.value(database.url)).pathname));
	const channel = yield* defaultChangesChannel(name).pipe(Effect.provide(Digest.layerWebCrypto));
	const pg = yield* PgClient.PgClient;
	const incoming = yield* pg.listen(channel);
	const received: string[] = [];
	const barriers = new Map<string, Deferred.Deferred<void>>();
	yield* Effect.forever(
		Queue.take(incoming).pipe(
			Effect.tap((message) =>
				Effect.sync(() => {
					const barrier = barriers.get(message.payload);
					if (barrier) {
						Deferred.doneUnsafe(barrier, Effect.void);
					} else if (message.payload.startsWith("[")) {
						received.push(message.payload);
					}
				}),
			),
		),
	).pipe(Effect.forkScoped);
	const delivered = Effect.gen(function* () {
		const payload = `barrier ${barriers.size}`;
		const barrier = Deferred.makeUnsafe<void>();
		barriers.set(payload, barrier);
		yield* pg.notify(channel, payload).pipe(Effect.orDie);
		yield* Deferred.await(barrier);
		return received.map((notification): unknown => JSON.parse(notification));
	});
	return delivered;
});
