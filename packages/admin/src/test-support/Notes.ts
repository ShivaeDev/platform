import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";

class Note extends Model.Class<Note>("AdminUsersNote")({ id: Schema.Number, title: Schema.String, userId: owner(Schema.String) }) {}

export const notesTable = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table notes (id serial primary key, title text not null, user_id text not null)`;
});

// The app keeps people's notes, so deleting an account has something of theirs to erase.
export const Notes = defineRepository(Note, { table: "notes" });
