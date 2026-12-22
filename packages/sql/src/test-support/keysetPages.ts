import { Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type KeysetOrder, keysetPage } from "#keysetPage.ts";
import { onPostgres } from "#test/engines.ts";
import { attempt } from "#test/outcome.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

const Row = Schema.Struct({ cursorAt: Schema.String, id: Schema.Number, rank: Schema.NumberFromString, seenAt: Schema.Date });
type Row = typeof Row.Type;
interface Cursor {
	readonly at: string;
	readonly id: number;
	readonly rank: number;
}
interface PageOptions {
	readonly after?: Cursor | undefined;
	readonly direction: "asc" | "desc";
	readonly limit: number;
	readonly sort: "rank" | "time";
	readonly tieDirection?: "asc" | "desc";
}

const create = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("keyset_rows");
	yield* ownTable(sql, table, sql`id integer primary key, rank numeric not null, seen_at timestamptz not null, owner text not null`);
	function readPage({ after, direction, limit, sort, tieDirection = direction }: PageOptions) {
		const orders: Record<PageOptions["sort"], KeysetOrder<Cursor>> = {
			rank: { column: sql`r.rank`, direction, value: (cursor) => cursor.rank },
			time: { column: sql`r.seen_at`, direction, value: (cursor) => cursor.at },
		};
		return keysetPage({
			after,
			cursorFor: (row: Row): Cursor => ({ at: row.cursorAt, id: row.id, rank: row.rank }),
			limit,
			orderBy: [orders[sort]],
			read: (page) =>
				sql`select r.id, r.rank, r.seen_at as "seenAt", to_json(r.seen_at) #>> '{}' as "cursorAt"
					from ${sql(table)} r where r.owner = ${"alice"} and ${page.seek} order by ${page.orderBy} limit ${page.limit}`.pipe(
					Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Row))),
				),
			tieBreaker: { column: sql`r.id`, direction: tieDirection, value: (cursor) => cursor.id },
		});
	}
	return { readPage, sql, table };
});

// Alice has four rows, so a walk that is still going after this many pages repeats them.
const MOST_PAGES = 5;

export const keysetPages = storyKit({
	...onPostgres,
	create,
	name: "PostgreSQL keyset pages",
	stages: ["rows"],
	verbs: ({ readPage }, story) => ({
		firstPage: (limit: number) => attempt(readPage({ direction: "asc", limit, sort: "rank" })),
		idsPerPage: (options: Omit<PageOptions, "after" | "limit">) =>
			Effect.gen(function* () {
				story.tell(`alice pages through her rows two at a time, ${options.sort} ${options.direction}ending`);
				const pages: number[][] = [];
				let after: Cursor | undefined;
				do {
					const page = yield* readPage({ ...options, after, limit: 2 });
					pages.push(page.rows.map(({ id }) => id));
					after = Option.getOrUndefined(page.next);
				} while (after !== undefined && pages.length < MOST_PAGES);
				return pages;
			}),
	}),
});

export function tiedRows() {
	return keysetPages.trait(
		"rows",
		"alice has ids 1-3 at rank 1 and id 4 at rank 2; ids 1 and 3 tie at .123002, id 2 is at .123001 and id 4 at .123999; bob has an earlier row",
		({ sql, table }) =>
			sql`insert into ${sql(table)} (id, rank, seen_at, owner) values
				(1, 1, '2026-01-01T00:00:00.123002Z', 'alice'),
				(2, 1, '2026-01-01T00:00:00.123001Z', 'alice'),
				(3, 1, '2026-01-01T00:00:00.123002Z', 'alice'),
				(4, 2, '2026-01-01T00:00:00.123999Z', 'alice'),
				(5, 1, '2026-01-01T00:00:00.123000Z', 'bob')`,
	);
}
