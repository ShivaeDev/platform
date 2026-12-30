import { Effect, Option, Schema } from "effect";
import * as Statement from "effect/sql/Statement";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";
import type { PgBossOperation } from "#server/error.ts";
import type { JobPageOptions } from "#server/health.ts";
import { queryRows } from "#server/inspection/adapters/queryRows.ts";
import { ListingCursor, ListingPageOptions } from "#server/inspection/listingCursor.ts";
import { unreadable } from "#server/storedRows.ts";

interface Listing<TRow> {
	readonly columns: (schema: string) => string;
	readonly direction: "asc" | "desc";
	readonly operation: PgBossOperation;
	readonly orderBy: "created_on" | "started_on";
	readonly queue: string;
	readonly row: Schema.Codec<TRow, unknown>;
	readonly state?: "active" | "failed";
	// The queue that holds the jobs, when it is not the one that people ask for.
	readonly storedIn?: string;
}

export const jobPage = Effect.fnUntraced(function* <TRow extends { readonly cursorAt: string; readonly id: string }>(
	{ columns, direction, operation, orderBy, queue, row, state, storedIn = queue }: Listing<TRow>,
	options: JobPageOptions,
) {
	const { cursor: after, limit } = yield* Schema.decodeUnknownEffect(ListingPageOptions)(options);
	const decodeRows = Schema.decodeUnknownEffect(Schema.Array(row));
	const page = yield* keysetPage({
		after,
		cursorFor: ({ cursorAt, id }: TRow) => [cursorAt, id] as const,
		limit,
		orderBy: [{ column: orderBy, direction, value: (cursor) => cursor[0] }],
		read: (query) =>
			queryRows(
				operation,
				(schema) =>
					Statement.fragment([
						Statement.literal(`SELECT ${columns(schema)}, to_json(${orderBy}) #>> '{}' AS "cursorAt" FROM ${schema}.job WHERE name = `),
						Statement.parameter(storedIn),
						Statement.literal(state === undefined ? " AND " : ` AND state = '${state}' AND `),
						...query.seek.segments,
						Statement.literal(" ORDER BY "),
						...query.orderBy.segments,
						Statement.literal(" LIMIT "),
						Statement.parameter(query.limit),
					]),
				queue,
			).pipe(Effect.flatMap((rows) => Effect.mapError(decodeRows(rows), unreadable(queue)))),
		tieBreaker: { column: "id", direction, value: (cursor) => cursor[1] },
	});
	return { next: Option.map(page.next, Schema.encodeSync(ListingCursor)), rows: page.rows };
});
