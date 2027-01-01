import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { Conflict, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import { command } from "#operation.ts";
import { held } from "#test/notes/Backstage.ts";
import { caller } from "#test/notes/caller.ts";
import { Of } from "#test/notes/queries.ts";
import { membershipRepository, noteRepository, notes } from "#test/notes/tables.ts";

const Write = command("write", {
	payload: { day: Schema.optionalKey(Schema.Number), list: Schema.optionalKey(Schema.String), texts: Schema.Array(Schema.String) },
	*run({ day = 1, list = "home", texts }) {
		const owner = yield* caller;
		const { insertVoid } = yield* noteRepository;
		yield* held("saves", "a change to save");
		yield* Effect.forEach(texts, (text) => insertVoid({ day, list, owner, text }));
		yield* held("replies", "the answer to a saved change");
	},
});

const Copy = command("copy", {
	payload: { owner: Schema.String },
	*run({ owner }) {
		const text = yield* Of.run({ owner });
		yield* (yield* noteRepository).insertVoid({ day: 1, list: "home", owner: yield* caller, text });
	},
});

const Edit = command("edit", {
	payload: { id: Schema.Number, text: Schema.String },
	*run(note) {
		yield* Effect.orDie((yield* noteRepository).updateVoid(note, { columns: ["text"] }));
	},
});

// Raw SQL announces nothing by itself, so the command names both lists, which its answer does not say.
const Move = command("move", {
	payload: { id: Schema.Number, list: Schema.String },
	*run({ id, list }) {
		const sql = yield* SqlClient.SqlClient;
		yield* held("saves", "a change to save");
		return yield* Effect.gen(function* () {
			const { list: left } = yield* Effect.orDie((yield* noteRepository).findById(id));
			yield* sql`update notes set list = ${list} where id = ${id}`;
			yield* invalidateOnCommit([notes.item(id), notes.bucket.list(left), notes.bucket.list(list)]);
			return list === "archive" ? yield* new Conflict({ message: "The archive takes no notes" }) : id;
		}).pipe(transact());
	},
});

const Join = command("join", {
	payload: { list: Schema.String },
	*run({ list }) {
		yield* (yield* membershipRepository).insertVoid({ list, person: yield* caller });
	},
});

const Leave = command("leave", {
	payload: { list: Schema.String },
	*run({ list }) {
		const { delete: remove, findOne } = yield* membershipRepository;
		const person = yield* caller;
		const { id } = yield* findOne({ where: { list, person } }).pipe(Effect.flatMap(Effect.fromOption), Effect.orDie);
		yield* remove(id);
	},
});

// It does not look at the single notes, so it can only say that any note may have changed.
const Clear = command("clear", {
	invalidates: () => [notes.list],
	payload: { day: Schema.Number },
	*run({ day }) {
		yield* SqlClient.SqlClient.use((sql) => sql`delete from notes where day = ${day}`);
	},
});

const Discard = command("discard", {
	invalidates: ({ list }) => [notes.bucket.list(list)],
	payload: { list: Schema.String },
	*run({ list }) {
		yield* SqlClient.SqlClient.use((sql) => sql`delete from notes where list = ${list}`);
	},
});

const Tidy = command("tidy", {
	*run() {
		yield* Effect.void;
	},
});

export const commands = [Write, Copy, Edit, Move, Join, Leave, Clear, Discard, Tidy] as const;

const done = { rejections: {}, success: Schema.Void } as const;
const personal = { rejections: { Unauthorized }, success: Schema.Void } as const;
export const commandWire = {
	clear: done,
	copy: personal,
	discard: done,
	edit: done,
	join: personal,
	leave: personal,
	move: { rejections: { Conflict }, success: Schema.Number },
	write: personal,
} as const;
