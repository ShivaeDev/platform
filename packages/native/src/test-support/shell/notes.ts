import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { Migrator, SqlClient } from "effect/sql";
import { collection } from "@shivaedev/changes/keys.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { definePush } from "@shivaedev/push/server/definePush.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";

class Note extends Model.Class<Note>("NativeStoryNote")({
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	title: Schema.String,
}) {}

const notes = collection("notes", Schema.Number);

export const Notes = contract("notes", {
	queries: [query("list", { readPolicy: () => Effect.succeed(true), reads: () => [notes.list], success: Schema.Array(Schema.String) })],
}).middleware(AuthenticatedUser);

export const NoteRepository = defineRepository(Note, { table: notes });

interface Told {
	readonly body: string;
	readonly title: string;
}

export const Push = definePush({
	news: {
		comments: { detail: "Also on your lock screen.", label: "Somebody writes on your note", message: (comment: Told) => comment, startsOff: true },
		reminders: { label: "Reminders", message: (reminder: Told) => reminder },
		tips: { label: "Tips", message: (tip: Told) => tip, urgency: "quiet" },
	},
	placeholder: { body: "You have a new reminder", title: "Notes" },
});

declare module "@shivaedev/push/Kind.ts" {
	interface Register {
		readonly push: typeof Push;
	}
}

export const migrations = {
	loader: Migrator.fromRecord({
		"1_notes": Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			yield* sql`create table notes (id integer generated always as identity primary key, title text not null)`;
		}),
	}),
};
