import type * as PgClient from "@effect/sql-pg/PgClient";
import { Effect, Queue } from "effect";
import type { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import type { PostgresChangeClient, PostgresNotification } from "#postgresChanges.ts";

// Keeps every announcement that PostgreSQL delivers before the feed reads it.
const recorded = Effect.fnUntraced(function* (listening: ReturnType<PostgresChangeClient["listen"]>, payloads: string[]) {
	const notifications = yield* listening;
	const forwarded = yield* Queue.unbounded<PostgresNotification, SqlError>();
	yield* Queue.take(notifications).pipe(
		Effect.tap(({ payload }) => Effect.sync(() => payload.startsWith("[") && payloads.push(payload))),
		Effect.flatMap((notification) => Queue.offer(forwarded, notification)),
		Effect.forever,
		Effect.catchCause((cause) => Queue.failCause(forwarded, cause)),
		Effect.forkScoped,
	);
	return forwarded;
});

export function recordingClient(client: PgClient.PgClient & SqlClient.SqlClient, payloads: string[]): PostgresChangeClient {
	return new Proxy(client, {
		get: (target, key, receiver) =>
			key === "listen" ? (channel: string) => recorded(client.listen(channel), payloads) : Reflect.get(target, key, receiver),
	});
}
