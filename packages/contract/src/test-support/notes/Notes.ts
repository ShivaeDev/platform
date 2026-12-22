import { Context, Effect, Option, Schema } from "effect";
import { Model } from "effect/schema";
import { Migrator, SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { defineModule } from "#defineModule.ts";
import { command, query } from "#operation.ts";
import { permissionReadPolicy } from "#permissionReadPolicy.ts";
import { CurrentViewer } from "#readPolicy.ts";
import { Roster } from "#test/notes/Roster.ts";

class Note extends Model.Class<Note>("NotesAppNote")({
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	owner: bucket(Schema.String),
	text: Schema.String,
}) {}

export const notes = collection("notes", Schema.Number, { owner: Schema.String });
const noteRepository = makeRepository(Note, { collection: notes });

// Whose notes a handler has read, in order. A refused person must leave no line here.
export class ReadNotes extends Context.Service<ReadNotes, string[]>()("@shivaedev/contract/test/notes/ReadNotes") {}

const caller = Effect.flatMap(CurrentViewer, (viewer) =>
	Option.match(viewer, {
		onNone: () => Effect.fail(new Unauthorized({ message: "Sign in first" })),
		onSome: ({ id }) => Effect.succeed(id),
	}),
);

const textsOf = Effect.fnUntraced(function* (owner: string) {
	(yield* ReadNotes).push(`${owner}'s notes`);
	const rows = yield* (yield* noteRepository).findMany({ orderBy: { direction: "asc", field: "id" }, where: { owner } });
	return rows.map(({ text }) => text).join(", ");
});

export const everyNote = Effect.gen(function* () {
	(yield* ReadNotes).push("every note");
	const rows = yield* (yield* noteRepository).findMany({ orderBy: { direction: "asc", field: "id" } });
	return rows.map(({ owner, text }) => `${owner}: ${text}`).join(", ");
});

const Of = query("of", {
	payload: { owner: Schema.String },
	readPolicy: ({ owner }, viewer) => Roster.use((roster) => roster.mayRead(owner, viewer)),
	*run({ owner }) {
		return yield* textsOf(owner);
	},
});

const All = query("all", {
	readPolicy: permissionReadPolicy({ name: "notes.read" }, (_permission, viewer) => Roster.use((roster) => roster.isAdmin(viewer))),
	reads: () => [],
	readsCollections: [notes],
	*run() {
		return yield* everyNote;
	},
});

const Mine = query("mine", {
	reads: (_payload, viewer) => Option.toArray(viewer).map(({ id }) => notes.bucket.owner(id)),
	*run() {
		return yield* textsOf(yield* caller);
	},
});

const Write = command("write", {
	payload: { text: Schema.String },
	*run({ text }) {
		yield* (yield* noteRepository).insert({ owner: yield* caller, text });
	},
});

export const Notes = defineModule({
	middleware: MaybeAuthenticated,
	name: "notes",
	operations: [Of, All, Mine, Write],
	wire: {
		all: { rejections: {}, success: Schema.String },
		mine: { rejections: { Unauthorized }, success: Schema.String },
		of: { rejections: {}, success: Schema.String },
		write: { rejections: { Unauthorized }, success: Schema.Void },
	},
});

export const migrations = {
	loader: Migrator.fromRecord({
		"001_notes": SqlClient.SqlClient.use(
			(sql) => sql`create table notes (id integer generated always as identity primary key, owner text not null, text text not null)`,
		),
	}),
};
