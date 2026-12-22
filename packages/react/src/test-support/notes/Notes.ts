import { Effect, Option, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { Conflict, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { Authenticated } from "@shivaedev/identity/middleware.ts";
import { ItemRepeated, Note, NoteDraft, NoteStore, TitleTaken } from "#test/notes/Store.ts";

const Add = command("add", {
	payload: NoteDraft,
	*run(draft) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).add({ ...draft, owner, text: "" });
	},
});

const Get = query("get", {
	payload: { id: Note.fields.id },
	*run({ id }) {
		const { id: owner } = yield* Identity;
		return yield* Option.match(yield* (yield* NoteStore).read(id, owner), {
			onNone: () => Effect.fail(new NotFound({ message: "This note is no longer here." })),
			onSome: Effect.succeed,
		});
	},
});

const List = query("list", {
	*run() {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).list(owner);
	},
});

const Save = command("save", {
	payload: { id: Note.fields.id, text: Note.fields.text, title: NoteDraft.fields.title, version: Note.fields.version },
	*run(note) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).save({ ...note, owner });
	},
});

export const Notes = defineModule({
	middleware: Authenticated,
	name: "notes",
	operations: [Add, Get, List, Save],
	wire: {
		add: { rejections: { ItemRepeated, TitleTaken }, success: Note },
		get: { rejections: { NotFound }, success: Note },
		list: { rejections: {}, success: Schema.Array(Note) },
		save: { rejections: { Conflict, TitleTaken }, success: Note },
	},
});
