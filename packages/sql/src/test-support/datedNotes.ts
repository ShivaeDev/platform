import { type DateTime, Effect, Schema } from "effect";
import { Model } from "effect/schema";
import * as TestClock from "effect/testing/TestClock";
import { Generated } from "#test/Generated.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Note extends Model.Class<Note>("Note")({
	body: Schema.optionalKey(Schema.String),
	createdAt: Model.DateTimeInsertFromDate,
	id: Generated,
	status: Schema.String.pipe(Schema.withConstructorDefault(Effect.succeed("open"))),
	title: Schema.String,
	updatedAt: Model.DateTimeUpdateFromDate,
}) {}

export const datedNotes = sqlStory({
	name: "dated notes",
	repositories: Effect.all({ notes: makeRepository(Note, { conflictColumns: ["title"], table: "notes" }) }),
	tables: `create table notes (id integer generated always as identity primary key, title text not null unique, body text not null default '',
		status text not null, "createdAt" timestamptz not null, "updatedAt" timestamptz not null)`,
	verbs: {},
});

export function writtenAt(at: DateTime.DateTime, ...titles: readonly string[]) {
	return datedNotes.trait("rows", `the notes 1 to ${titles.length} are ${titles.join(", ")}`, ({ repositories: { notes } }) =>
		Effect.andThen(TestClock.setTime(at.epochMilliseconds), notes.insertMany(titles.map((title) => ({ title })))),
	);
}
