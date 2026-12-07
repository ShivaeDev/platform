import { Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { UnsupportedEventVersion } from "#errors.ts";
import type { EventStoreOptions } from "#types.ts";

const Entry = Schema.Struct({
	eventVersion: Schema.Int,
	payload: Schema.Unknown,
	requestId: Schema.String,
	streamVersion: Schema.Int,
});

const Range = Schema.Struct({ after: Schema.Int, store: Schema.String, stream: Schema.String });

export const readEvents = Effect.fn("Events.readEvents")(function* <A, E, TUpcastError>(
	options: EventStoreOptions<A, E, TUpcastError>,
	stream: string,
	after = 0,
) {
	const sql = yield* SqlClient.SqlClient;
	const entries = yield* SqlSchema.findAll({
		execute: (range) =>
			sql`select event_version as "eventVersion", payload, request_id as "requestId", stream_version as "streamVersion"
			from events_log where store = ${range.store} and stream = ${range.stream} and stream_version > ${range.after}
			order by stream_version`.withoutTransform,
		Request: Range,
		Result: Entry,
	})({ after, store: options.name, stream });
	return yield* Effect.forEach(entries, (entry) =>
		Effect.gen(function* () {
			let payload = entry.payload;
			if (entry.eventVersion !== options.version) {
				if (options.upcast === undefined) {
					return yield* Effect.fail(new UnsupportedEventVersion({ currentVersion: options.version, storedVersion: entry.eventVersion }));
				}
				payload = yield* options.upcast({ payload: entry.payload, version: entry.eventVersion });
			}
			return {
				requestId: entry.requestId,
				stream,
				streamVersion: entry.streamVersion,
				value: yield* Schema.decodeUnknownEffect(Schema.toCodecJson(options.schema))(payload),
			};
		}),
	);
});
