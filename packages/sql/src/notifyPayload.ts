import { Effect, Schema } from "effect";
import { SqlError, UnknownError } from "effect/sql/SqlError";
import { SyncToken } from "@shivaedev/changes/syncToken.ts";

const NotificationKeys = Schema.Array(Schema.Union([Schema.String, Schema.Finite]));
export const decodeKeys = Schema.decodeUnknownEffect(Schema.fromJsonString(NotificationKeys));
// Listeners skip payloads that are not arrays, so a host from before sync tokens ignores this object.
const SyncPayload = Schema.fromJsonString(Schema.Struct({ sync: SyncToken }));
export const SYNC_PREFIX = '{"sync":';
export const encodeSync = Schema.encodeSync(SyncPayload);
export const decodeSync = Schema.decodeUnknownOption(SyncPayload);
const encoder = new TextEncoder();
const LIMIT = 8000;

function notificationError(message: string, cause: unknown = message) {
	return new SqlError({ reason: new UnknownError({ cause, message, operation: "notify" }) });
}

export const encodeKeys = Effect.fnUntraced(function* (keys: readonly unknown[]) {
	const valid = yield* Schema.decodeUnknownEffect(NotificationKeys)(keys).pipe(
		Effect.mapError((cause) => notificationError("PostgreSQL invalidation keys must be strings or finite numbers", cause)),
	);
	const batches: (string | number)[][] = [];
	let size = LIMIT;
	for (const key of valid) {
		// Each key is followed by a comma or the closing bracket.
		const added = encoder.encode(JSON.stringify(key)).length + 1;
		if (1 + added >= LIMIT) {
			return yield* Effect.fail(notificationError("A PostgreSQL invalidation key exceeds the NOTIFY payload limit"));
		}
		if (size + added >= LIMIT) {
			batches.push([]);
			size = 1;
		}
		batches.at(-1)?.push(key);
		size += added;
	}
	return batches.map((batch) => JSON.stringify(batch));
});
