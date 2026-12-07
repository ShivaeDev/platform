import { Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { readEvents } from "#readEvents.ts";
import type { EventStoreOptions } from "#types.ts";

const Checkpoint = Schema.Struct({ projection: Schema.String, store: Schema.String, stream: Schema.String });
const Progress = Schema.Struct({ version: Schema.Int });

export const projectStream = Effect.fn("Events.projectStream")(function* <A, E, TUpcastError>(
	options: EventStoreOptions<A, E, TUpcastError>,
	stream: string,
) {
	const sql = yield* SqlClient.SqlClient;
	const progress = SqlSchema.findOne({
		execute: (checkpoint) =>
			sql`select version from events_progress
				where store = ${checkpoint.store} and projection = ${checkpoint.projection} and stream = ${checkpoint.stream} for update`,
		Request: Checkpoint,
		Result: Progress,
	});
	const checkpoints: { readonly projection: (typeof options.projections)[number]; readonly version: number }[] = [];
	for (const projection of options.projections) {
		yield* sql`insert into events_progress (store, projection, stream, version)
			values (${options.name}, ${projection.name}, ${stream}, 0) on conflict do nothing`;
		// The insert above guarantees the row, so a missing one is a defect, not a caller failure.
		const { version } = yield* progress({ projection: projection.name, store: options.name, stream }).pipe(
			Effect.catchTag("NoSuchElementError", Effect.die),
		);
		checkpoints.push({ projection, version });
	}
	if (checkpoints.length === 0) {
		return;
	}
	const events = yield* readEvents(options, stream, Math.min(...checkpoints.map(({ version }) => version)));
	for (const event of events) {
		for (const { projection, version } of checkpoints) {
			if (event.streamVersion <= version) {
				continue;
			}
			yield* projection.apply(event);
			yield* sql`update events_progress set version = ${event.streamVersion}
				where store = ${options.name} and projection = ${projection.name} and stream = ${stream}`;
		}
	}
});
