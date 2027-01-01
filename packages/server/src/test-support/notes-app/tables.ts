import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { Migrator, SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";

class List extends Model.Class<List>("NotesAppList")({ id: Schema.String, owner: bucket(Schema.String) }) {}
class Note extends Model.Class<Note>("NotesAppNote")({ id: Schema.String, listId: bucket(Schema.String), text: Schema.String }) {}

export const lists = collection("lists", Schema.String, { owner: Schema.String });
export const notes = collection("notes", Schema.String, { listId: Schema.String });
export const settings = collection("settings", Schema.String);

export const ListRepository = defineRepository(List, { table: lists });
export const NoteRepository = defineRepository(Note, { table: notes });

export const migrations = {
	loader: Migrator.fromRecord({
		"001_notes": SqlClient.SqlClient.use((sql) =>
			Effect.gen(function* () {
				yield* sql`create table lists (id text primary key, owner text not null)`;
				yield* sql`create table notes (id text primary key, list_id text not null references lists, text text not null)`;
				yield* sql`create table themes (owner text primary key, theme text not null)`;
			}),
		),
	}),
};
