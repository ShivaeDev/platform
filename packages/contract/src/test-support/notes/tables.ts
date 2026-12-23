import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { Migrator, SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { createJournals } from "#test/journal/Journal.ts";
import { createTrips } from "#test/trips/Trips.ts";

const generatedId = Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number });

class Note extends Model.Class<Note>("NotesAppNote")({
	day: Schema.Number,
	id: generatedId,
	list: bucket(Schema.String),
	owner: bucket(Schema.String),
	text: Schema.String,
}) {}
class Membership extends Model.Class<Membership>("NotesAppMembership")({
	id: generatedId,
	list: Schema.String,
	person: bucket(Schema.String),
}) {}

export const notes = collection("notes", Schema.Number, { list: Schema.String, owner: Schema.String }, { ownerDay: ["owner", "day"] });
export const memberships = collection("memberships", Schema.Number, { person: Schema.String });

export const noteRepository = makeRepository(Note, { collection: notes });
export const membershipRepository = makeRepository(Membership, { collection: memberships });

export const migrations = {
	loader: Migrator.fromRecord({
		"001_notes": Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const id = sql.literal("id integer generated always as identity primary key");
			yield* sql`create table notes (${id}, owner text not null, list text not null default 'home', day integer not null default 1, text text not null)`;
			yield* sql`create table memberships (${id}, person text not null, list text not null)`;
		}),
		"002_trips": createTrips,
		"003_journals": createJournals,
	}),
};
