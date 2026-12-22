import { Effect, Option, Schema } from "effect";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { permissionReadPolicy } from "@shivaedev/contract/permissionReadPolicy.ts";
import { AuthUnavailable, Conflict, Forbidden, NotFound, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { Identity, SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import { ItemRepeated, Note, NoteDraft, NoteLocked, NoteStore, NoteSyncing, notes, TitleTaken } from "#test/notes/Store.ts";

const refusals = { AuthUnavailable, Conflict, Forbidden, NoteLocked, NoteSyncing, TooManyRequests };

const Add = command("add", {
	payload: NoteDraft,
	*run(draft) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).add({ ...draft, owner, text: "" });
	},
});

const Everything = query("everything", {
	readPolicy: permissionReadPolicy(ReadEverything.any, (required) =>
		Effect.map(SessionUser, ({ permissions }) => hasPermission(permissions, required)),
	),
	readsCollections: [notes],
	*run() {
		return yield* (yield* NoteStore).everything;
	},
});

const Find = query("find", {
	payload: { text: Schema.String },
	*run({ text }) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).find(text, owner);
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

const Pin = command("pin", {
	payload: { id: Note.fields.id },
	*run({ id }) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).pin(id, true, owner);
	},
});

const Remove = command("remove", {
	payload: { id: Note.fields.id },
	*run({ id }) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).remove(id, owner);
	},
});

const Restore = command("restore", {
	payload: { note: Note },
	*run({ note }) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).restore({ ...note, owner });
	},
});

const Save = command("save", {
	payload: { id: Note.fields.id, text: Note.fields.text, title: NoteDraft.fields.title, version: Note.fields.version },
	*run(note) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).save({ ...note, owner });
	},
});

const Unpin = command("unpin", {
	payload: { id: Note.fields.id },
	*run({ id }) {
		const { id: owner } = yield* Identity;
		return yield* (yield* NoteStore).pin(id, false, owner);
	},
});

export const Notes = defineModule({
	middleware: AuthenticatedUser,
	name: "notes",
	operations: [Add, Everything, Find, Get, List, Pin, Remove, Restore, Save, Unpin],
	wire: {
		add: { rejections: { ItemRepeated, TitleTaken }, success: Note },
		everything: { rejections: {}, success: Schema.Array(Note) },
		find: { rejections: {}, success: Schema.Array(Note) },
		get: { rejections: { ...refusals, NotFound }, success: Note },
		list: { rejections: {}, success: Schema.Array(Note) },
		pin: { rejections: { ...refusals, NotFound }, success: Note },
		remove: { rejections: { NotFound }, success: Note },
		restore: { rejections: { TitleTaken }, success: Note },
		save: { rejections: { ...refusals, TitleTaken }, success: Note },
		unpin: { rejections: { ...refusals, NotFound }, success: Note },
	},
});
