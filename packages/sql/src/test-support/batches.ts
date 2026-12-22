import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { BatchReading, type ReadingInput, WIDE_COLUMNS, Wide } from "#test/batchModels.ts";
import { onPostgres } from "#test/engines.ts";
import { attempt } from "#test/outcome.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

type BatchWrite = "insertMany" | "insertManyOrIgnore" | "upsertMany";

const readingEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("batch_readings");
	yield* ownTable(
		sql,
		table,
		sql`id integer generated always as identity primary key, source text unique not null,
			amount text not null check (amount::numeric >= 0), label text not null, note text default 'default note'`,
	);
	return yield* makeRepository(BatchReading, { conflictColumns: ["source"], idColumn: "id", spanPrefix: "BatchReading", tableName: table });
});

type Readings = Effect.Success<ReturnType<typeof readingEngine>>;

function printed({ amount, label, note, source }: BatchReading) {
	return `${source}: ${amount} ${label}, ${note}`;
}

function readingVerbs(readings: Readings, tell: (line: string) => void) {
	const writes: Record<BatchWrite, (rows: readonly ReadingInput[]) => Effect.Effect<unknown, unknown>> = {
		insertMany: (rows) => Effect.map(readings.insertMany(rows), (inserted) => inserted.map(printed)),
		insertManyOrIgnore: (rows) => Effect.map(readings.insertManyOrIgnore(rows), (inserted) => inserted.map(printed)),
		upsertMany: (rows) =>
			Effect.map(readings.upsertMany(rows, { updateColumns: ["amount"] }), (results) =>
				results.map(({ inserted, row }) => `${inserted ? "inserted" : "updated"} ${printed(row)}`),
			),
	};
	return {
		storedReadings: () => Effect.map(readings.findMany({ orderBy: { direction: "asc", field: "source" } }), (rows) => rows.map(printed)),
		upsertNote: (reading: ReadingInput) =>
			Effect.suspend(() => {
				tell(`an upsert of ${reading.source} lists the note, and the reading ${reading.note === undefined ? "brings none" : "brings one"}`);
				return attempt(Effect.map(readings.upsert(reading, { updateColumns: ["note"] }), ({ row }) => printed(row)));
			}),
		writeBatch: (write: BatchWrite, rows: readonly ReadingInput[]) =>
			Effect.suspend(() => {
				tell(`${write} writes ${rows.length} readings${write === "upsertMany" ? ", updating the amount" : ""}`);
				return attempt(writes[write](rows));
			}),
	};
}

export const batchReadings = storyKit({
	...onPostgres,
	create: readingEngine,
	name: "PostgreSQL batch writes",
	stages: ["rows"],
	verbs: (engine, story) => readingVerbs(engine, story.tell),
});

export function readingsStored(rows: readonly ReadingInput[]) {
	return batchReadings.trait("rows", `the readings ${rows.map(({ source }) => source).join(", ")} are stored`, (readings) =>
		readings.insertMany(rows),
	);
}

const wideEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("batch_wide");
	yield* ownTable(sql, table, sql`id integer primary key, ${sql.csv(WIDE_COLUMNS.map((column) => sql`${sql(column)} integer not null`))}`);
	return yield* makeRepository(Wide, { idColumn: "id", spanPrefix: "BatchWide", tableName: table });
});

export function wideRow(id: number) {
	return { ...Object.fromEntries(WIDE_COLUMNS.map((column) => [column, 1])), id };
}

export const wideReadings = storyKit({
	...onPostgres,
	create: wideEngine,
	name: "PostgreSQL wide batches",
	stages: ["rows"],
	verbs: (wide, story) => ({
		insertWideRows: (count: number) =>
			Effect.suspend(() => {
				story.tell(`insertMany writes ${count} rows of ${WIDE_COLUMNS.length + 1} columns each`);
				return Effect.map(wide.insertMany(Array.from({ length: count }, (_, id) => wideRow(id))), (rows) => rows.map(({ id }) => id));
			}),
		storedWideRow: (id: number) => Effect.map(wide.findById(id), (row) => ({ ...row })),
	}),
});
