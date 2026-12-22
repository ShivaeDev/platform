import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect, type Layer, Option, Schema, Stream } from "effect";
import { identity } from "effect/Function";
import { camelToSnake, snakeToCamel } from "effect/String";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clientOptions } from "#clientOptions.ts";
import { jsonb } from "#jsonb.ts";
import { postgresLayer } from "#postgresLayer.ts";
import { makeRepository } from "#repository.ts";
import { postgresOptions, testDatabase } from "#test/postgres.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

class DatedRow extends Model.Class<DatedRow>("DatedRow")({
	createdAt: Schema.Date,
	id: Schema.Int,
}) {}

interface Dated {
	readonly createdAt: Date;
	readonly id: number;
}

const WHEN_NEWER = { updateColumns: ["createdAt"], updateWhere: { createdAt: { lt: { excluded: "createdAt" } } } } as const;

function printed(date: Date) {
	return date.toISOString().slice(11, 16);
}

function plain({ createdAt, id }: Dated) {
	return { createdAt, id };
}

function datedEngine(column: string) {
	return Effect.fnUntraced(function* () {
		const sql = yield* SqlClient.SqlClient;
		const tableName = uniqueTable("client_names");
		yield* ownTable(sql, tableName, sql`id integer primary key, ${sql.literal(`"${column}"`)} timestamptz not null`);
		return {
			rows: yield* makeRepository(DatedRow, { conflictColumns: ["id"], idColumn: "id", spanPrefix: "DatedRow", tableName }),
			sql,
			tableName,
		};
	});
}

type DatedEngine = Effect.Success<ReturnType<ReturnType<typeof datedEngine>>>;

function datedVerbs({ rows, sql, tableName }: DatedEngine, tell: (line: string) => void) {
	return {
		findByCreatedAt: (createdAt: Date) =>
			rows.findMany({ orderBy: { direction: "asc", field: "createdAt" }, select: ["createdAt"], where: { createdAt } }),
		insertRow: (createdAt: Date) =>
			Effect.suspend(() => {
				tell(`the repository inserts row 1 created at ${printed(createdAt)}`);
				return Effect.map(rows.insert({ createdAt, id: 1 }), plain);
			}),
		rawCreatedAtStream: () => Stream.runCollect(sql`select created_at from ${sql(tableName)}`.stream),
		rawCreatedAtWhere: (createdAt: Date) => sql`select created_at from ${sql(tableName)} where ${sql("createdAt")} = ${createdAt}`,
		rawCreatedAtWithRowId: () => sql`select "createdAt", id as row_id from ${sql(tableName)}`,
		storedCreatedAt: () => sql`select created_at from ${sql(tableName)}`.withoutTransform,
		syncWhenNewer: (createdAt: Date) =>
			Effect.suspend(() => {
				tell(`a conditional upsert offers row 1 created at ${printed(createdAt)}, applied only when it is newer`);
				return Effect.map(
					rows.upsert({ createdAt, id: 1 }, WHEN_NEWER),
					Option.match({
						onNone: () => "unchanged",
						onSome: ({ inserted, row }) => `${inserted ? "inserted" : "updated"} ${printed(row.createdAt)}`,
					}),
				);
			}),
	};
}

function namesKit(name: string, column: string, options: object) {
	return storyKit({
		clock: "test",
		create: datedEngine(column),
		layer: postgresLayer(postgresOptions.url, { ...postgresOptions, ...options }),
		name,
		runIf: testDatabase,
		stages: ["rows"],
		verbs: (engine, story) => datedVerbs(engine, story.tell),
	});
}

export const snakeCaseNames = namesKit("snake_case SQL names", "created_at", clientOptions({}));
export const preservedNames = namesKit("preserved SQL names", "createdAt", clientOptions({}, { snakeCase: false }));
export const customNames = namesKit(
	"custom SQL names",
	"createdAt",
	clientOptions({ transformQueryNames: identity, transformResultNames: identity }),
);

const Counts = Schema.Record(Schema.String, Schema.Int);

class CountedRow extends Model.Class<CountedRow>("CountedRow")({
	id: Schema.Int,
	itemCounts: jsonb(Counts),
}) {}

type Counted = typeof Counts.Type;

const countedEngine = Effect.fnUntraced(function* () {
	const pg = yield* PgClient.PgClient;
	const tableName = uniqueTable("client_json_names");
	yield* ownTable(pg, tableName, pg`id integer primary key, item_counts jsonb not null`);
	return { pg, rows: yield* makeRepository(CountedRow, { idColumn: "id", spanPrefix: "CountedRow", tableName }), tableName };
});

type CountedEngine = Effect.Success<ReturnType<typeof countedEngine>>;

function countedVerbs({ pg, rows, tableName }: CountedEngine, tell: (line: string) => void) {
	return {
		insertCounts: (itemCounts: Counted) =>
			Effect.suspend(() => {
				tell(`the repository inserts row 1 counting ${Object.keys(itemCounts).join(" and ")}`);
				return Effect.asVoid(rows.insert({ id: 1, itemCounts }));
			}),
		insertJsonFragment: (itemCounts: Counted) =>
			Effect.suspend(() => {
				tell(`raw SQL inserts row 2 counting ${Object.keys(itemCounts).join(" and ")} through sql.json`);
				return Effect.asVoid(pg`insert into ${pg(tableName)} (id, item_counts) values (2, ${pg.json(itemCounts)})`);
			}),
		readCounts: () => Effect.map(rows.findById(1), ({ itemCounts }) => itemCounts),
		storedCounts: () =>
			Effect.map(pg`select item_counts from ${pg(tableName)} order by id`.withoutTransform, (found) => found.map((row) => row.item_counts)),
	};
}

function countedKit(name: string, layer: Layer.Layer<PgClient.PgClient | SqlClient.SqlClient, unknown>) {
	return storyKit({
		clock: "test",
		create: countedEngine,
		layer,
		name,
		runIf: testDatabase,
		stages: ["rows"],
		verbs: (engine, story) => countedVerbs(engine, story.tell),
	});
}

export const snakeCaseJson = countedKit(
	"snake_case SQL names over jsonb",
	postgresLayer(postgresOptions.url, { ...postgresOptions, ...clientOptions({}) }),
);
export const ownTransformsJson = countedKit(
	"postgresLayer with its own name transforms over jsonb",
	postgresLayer(postgresOptions.url, { ...postgresOptions, transformQueryNames: camelToSnake, transformResultNames: snakeToCamel }),
);
export const nativeSnakeCaseJson = countedKit(
	"native PgClient with clientOptions over jsonb",
	PgClient.layer(clientOptions({ url: postgresOptions.url })),
);
