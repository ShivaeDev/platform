import { Context, Effect, Layer, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

class Note extends Model.Class<Note>("AdminUsersNote")({ id: Schema.Number, title: Schema.String, userId: owner(Schema.String) }) {}

export const notesTable = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table notes (id serial primary key, title text not null, "userId" text not null)`;
});

const makeNotes = makeRepository(Note, { tableName: "notes" });

// The app keeps people's notes, so deleting an account has something of theirs to erase.
export class Notes extends Context.Service<Notes, Effect.Success<typeof makeNotes>>()("@shivaedev/admin/test/Notes") {
	static readonly layer = Layer.effect(Notes, makeNotes);
}
