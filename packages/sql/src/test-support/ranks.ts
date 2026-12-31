import { Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { type KeysetOrder, keysetPage } from "#keysetPage.ts";
import { readSql } from "#readSql.ts";
import { sqlStory } from "#test/sqlStory.ts";

const Rank = Schema.Struct({ at: Schema.String, id: Schema.Number, rank: Schema.NumberFromString });
type Rank = typeof Rank.Type;

interface Paging {
	readonly direction: "asc" | "desc";
	readonly limit?: number;
	readonly sort: "rank" | "time";
	readonly tieDirection?: "asc" | "desc";
}

export const ranks = sqlStory({
	name: "pages of ranks",
	repositories: Effect.all({}),
	tables: "create table ranks (id integer primary key, rank numeric not null, seen_at timestamptz not null, owner text not null)",
	verbs: {},
});

export const tiedRanks = ranks.trait(
	"rows",
	"alice's ids 1 to 3 share rank 1 and one millisecond, in which 2 comes first and 1 ties with 3; her id 4 has rank 2 and is later; bob has a row before them",
	({ sql }) => sql`insert into ranks (id, rank, seen_at, owner) values
		(1, 1, '2026-01-01T00:00:00.123002Z', 'alice'), (2, 1, '2026-01-01T00:00:00.123001Z', 'alice'), (3, 1, '2026-01-01T00:00:00.123002Z', 'alice'),
		(4, 2, '2026-01-01T00:00:00.123999Z', 'alice'), (5, 1, '2026-01-01T00:00:00.123000Z', 'bob')`,
);

// The ids of alice's rows, page by page. She has four, so a walk that is still going after five pages repeats them.
export const pagesOf = Effect.fnUntraced(function* ({ direction, limit = 2, sort, tieDirection = direction }: Paging) {
	const sql = yield* SqlClient.SqlClient;
	const orders: Record<Paging["sort"], KeysetOrder<Rank>> = {
		rank: { column: sql`rank`, direction, value: ({ rank }) => rank },
		time: { column: sql`seen_at`, direction, value: ({ at }) => at },
	};
	const pages: number[][] = [];
	let after: Rank | undefined;
	do {
		const page = yield* keysetPage({
			after,
			cursorFor: (row: Rank) => row,
			limit,
			orderBy: [orders[sort]],
			read: ({ limit: most, orderBy, seek }) =>
				readSql(
					Rank,
				)`select id, rank, to_json(seen_at) #>> '{}' as at from ranks where owner = 'alice' and ${seek} order by ${orderBy} limit ${most}`,
			tieBreaker: { column: sql`id`, direction: tieDirection, value: ({ id }) => id },
		});
		pages.push(page.rows.map(({ id }) => id));
		after = Option.getOrUndefined(page.next);
	} while (after !== undefined && pages.length < 5);
	return pages;
});
