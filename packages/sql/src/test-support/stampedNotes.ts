import { DateTime, Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { onPostgres } from "#test/engines.ts";
import { attempt } from "#test/outcome.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

export class StampedNote extends Model.Class<StampedNote>("StampedNote")({
	body: Schema.optionalKey(Schema.String),
	createdAt: Model.DateTimeInsertFromDate,
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	title: Schema.String,
	updatedAt: Model.DateTimeUpdateFromDate,
}) {}

const stampedEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("stamped_notes");
	yield* ownTable(
		sql,
		table,
		sql`id integer generated always as identity primary key, title text not null unique, body text not null default '', "createdAt" timestamptz not null, "updatedAt" timestamptz not null`,
	);
	return { notes: yield* makeRepository(StampedNote, { conflictColumns: ["title"], idColumn: "id", spanPrefix: "StampedNote", tableName: table }) };
});

type StampedEngine = Effect.Success<ReturnType<typeof stampedEngine>>;

function noteStamps(row: StampedNote) {
	return { body: row.body, createdAt: DateTime.formatIso(row.createdAt), title: row.title, updatedAt: DateTime.formatIso(row.updatedAt) };
}

function stamps(row: StampedNote | string) {
	return typeof row === "string" ? row : noteStamps(row);
}

function upserted(result: { readonly inserted: boolean; readonly row: StampedNote } | string) {
	return typeof result === "string" ? result : { inserted: result.inserted, ...noteStamps(result.row) };
}

function stampedVerbs({ notes }: StampedEngine, tell: (line: string) => void) {
	return {
		clockAt: (iso: string) =>
			Effect.suspend(() => {
				tell(`the clock reads ${iso}`);
				return TestClock.setTime(Date.parse(iso));
			}),
		insertNote: (title: string) =>
			Effect.suspend(() => {
				tell(`note "${title}" is inserted without createdAt or updatedAt`);
				return Effect.map(attempt(notes.insert({ title })), stamps);
			}),
		insertNoteCreatedAt: (title: string, iso: string) =>
			Effect.suspend(() => {
				tell(`note "${title}" is inserted with createdAt overridden to ${iso}`);
				return Effect.map(attempt(notes.insert({ createdAt: Model.Override(DateTime.makeUnsafe(iso)), title })), stamps);
			}),
		insertNotes: (...titles: readonly string[]) =>
			Effect.suspend(() => {
				tell(`notes ${titles.map((title) => `"${title}"`).join(" and ")} are inserted together without createdAt or updatedAt`);
				return Effect.map(attempt(notes.insertMany(titles.map((title) => ({ title })))), (rows) =>
					typeof rows === "string" ? rows : rows.map(stamps),
				);
			}),
		note: (id: number) => Effect.map(attempt(notes.findById(id)), stamps),
		retitle: (id: number, title: string) =>
			Effect.suspend(() => {
				tell(`note ${id} is updated to title "${title}" without updatedAt`);
				return Effect.map(attempt(notes.update({ id, title })), stamps);
			}),
		upsertNote: (title: string, body: string, updateColumns: readonly ["body", ...("body" | "updatedAt")[]]) =>
			Effect.suspend(() => {
				tell(`note "${title}" is upserted with body "${body}" without createdAt or updatedAt, updating ${updateColumns.join(" and ")} on conflict`);
				return Effect.map(attempt(notes.upsert({ body, title }, { updateColumns })), upserted);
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

export function noteStored(title: string, iso: string) {
	return stampedNotes.trait("rows", `note 1 "${title}" was inserted while the clock read ${iso}`, ({ notes }) =>
		Effect.andThen(TestClock.setTime(Date.parse(iso)), notes.insertVoid({ title })),
	);
}
