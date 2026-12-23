import { DateTime, Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { onPostgres } from "#test/engines.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

class StampedNote extends Model.Class<StampedNote>("StampedNote")({
	body: Schema.optionalKey(Schema.String),
	createdAt: Model.DateTimeInsertFromDate,
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	status: Schema.String.pipe(Schema.withConstructorDefault(Effect.succeed("open"))),
	title: Schema.String,
	updatedAt: Model.DateTimeUpdateFromDate,
}) {}

const stampedEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("stamped_notes");
	yield* ownTable(
		sql,
		table,
		sql`id integer generated always as identity primary key, title text not null unique, body text not null default '', status text not null, "createdAt" timestamptz not null, "updatedAt" timestamptz not null`,
	);
	return { notes: yield* makeRepository(StampedNote, { conflictColumns: ["title"], idColumn: "id", spanPrefix: "StampedNote", tableName: table }) };
});

type StampedEngine = Effect.Success<ReturnType<typeof stampedEngine>>;

function noteStamps(row: StampedNote) {
	return {
		body: row.body,
		createdAt: DateTime.formatIso(row.createdAt),
		status: row.status,
		title: row.title,
		updatedAt: DateTime.formatIso(row.updatedAt),
	};
}

function stampedVerbs({ notes }: StampedEngine, tell: (line: string) => void) {
	return {
		clockAt: (iso: string) =>
			Effect.suspend(() => {
				tell(`the clock reads ${iso}`);
				return TestClock.setTime(Date.parse(iso));
			}),
		finish: (id: number) =>
			Effect.suspend(() => {
				tell(`only the status of note ${id} is updated to "done"`);
				return Effect.orDie(notes.updateVoid({ id, status: "done" }, { columns: ["status"] }));
			}),
		insertNote: (title: string) =>
			Effect.suspend(() => {
				tell(`note "${title}" is inserted without createdAt or updatedAt`);
				return Effect.orDie(notes.insert({ title }));
			}),
		insertNoteCreatedAt: (title: string, iso: string) =>
			Effect.suspend(() => {
				tell(`note "${title}" is inserted with createdAt overridden to ${iso}`);
				return Effect.orDie(notes.insert({ createdAt: Model.Override(DateTime.makeUnsafe(iso)), title }));
			}),
		insertNotes: (...titles: readonly string[]) =>
			Effect.suspend(() => {
				tell(`notes ${titles.map((title) => `"${title}"`).join(" and ")} are inserted together without createdAt or updatedAt`);
				return Effect.orDie(notes.insertMany(titles.map((title) => ({ title }))));
			}),
		notes: () => Effect.map(notes.findMany({ orderBy: { direction: "asc", field: "id" } }), (rows) => rows.map(noteStamps)),
		retitle: (id: number, title: string) =>
			Effect.suspend(() => {
				tell(`note ${id} is read, and the whole row is updated with title "${title}"`);
				return Effect.orDie(Effect.flatMap(notes.findById(id), (note) => notes.update({ ...note, title })));
			}),
		retitleOnly: (id: number, title: string) =>
			Effect.suspend(() => {
				tell(`note ${id} is read, and only its title is updated to "${title}"`);
				return Effect.orDie(Effect.flatMap(notes.findById(id), (note) => notes.update({ ...note, title }, { columns: ["title"] })));
			}),
		retitleUpdatedAt: (id: number, title: string, iso: string) =>
			Effect.suspend(() => {
				tell(`only the title of note ${id} is updated to "${title}", with ${iso} as its update time`);
				return Effect.orDie(notes.update({ id, title, updatedAt: DateTime.makeUnsafe(iso) }, { columns: ["title", "updatedAt"] }));
			}),
		upsertNote: (title: string, body: string, updateColumns: readonly ["body", ...("body" | "updatedAt")[]]) =>
			Effect.suspend(() => {
				tell(`note "${title}" is upserted with body "${body}" without createdAt or updatedAt, updating ${updateColumns.join(" and ")} on conflict`);
				return Effect.orDie(notes.upsert({ body, title }, { updateColumns }));
			}),
	};
}

export const stampedNotes = storyKit({
	...onPostgres,
	create: stampedEngine,
	name: "PostgreSQL generated model dates",
	stages: ["rows"],
	verbs: (engine, story) => stampedVerbs(engine, story.tell),
});

export function notesStored(iso: string, ...titles: readonly string[]) {
	return stampedNotes.trait("rows", `the notes ${titles.join(", ")} were inserted in this order while the clock read ${iso}`, ({ notes }) =>
		Effect.andThen(TestClock.setTime(Date.parse(iso)), notes.insertMany(titles.map((title) => ({ title })))),
	);
}
