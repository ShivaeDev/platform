import { Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { NotFound, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { query } from "#operation.ts";
import { permissionReadPolicy } from "#permissionReadPolicy.ts";
import { CurrentViewer } from "#readPolicy.ts";
import { Readings, reading } from "#test/notes/Readings.ts";
import { Roster } from "#test/notes/Roster.ts";
import { membershipRepository, memberships, noteRepository, notes } from "#test/notes/tables.ts";

const byId = { orderBy: { direction: "asc", field: "id" } } as const;
const decodeTexts = Schema.decodeUnknownEffect(Schema.Array(Schema.Struct({ text: Schema.String })));

export const caller = Effect.flatMap(CurrentViewer, (viewer) =>
	Option.match(viewer, {
		onNone: () => Effect.fail(new Unauthorized({ message: "Sign in first" })),
		onSome: ({ id }) => Effect.succeed(id),
	}),
);

function texts(rows: readonly { readonly text: string }[]) {
	return rows.map(({ text }) => text).join(", ");
}

export const everyNote = reading(
	"every note",
	Effect.gen(function* () {
		const rows = yield* (yield* noteRepository).findMany(byId);
		return rows.map(({ owner, text }) => `${owner}: ${text}`).join(", ");
	}),
);

const Of = query("of", {
	payload: { owner: Schema.String },
	readPolicy: ({ owner }, viewer) => Roster.use((roster) => roster.mayRead(owner, viewer)),
	*run({ owner }) {
		const { findMany } = yield* noteRepository;
		return yield* reading(`${owner}'s notes`, Effect.map(findMany({ ...byId, where: { owner } }), texts));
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

// It names the caller's notes as what it follows, although it reads every note and sorts out the others itself.
const Mine = query("mine", {
	reads: (_payload, viewer) => Option.toArray(viewer).map(({ id }) => notes.bucket.owner(id)),
	*run() {
		const person = yield* caller;
		const { findMany } = yield* noteRepository;
		return yield* reading(
			`${person}'s own notes`,
			Effect.map(findMany(byId), (rows) => texts(rows.filter(({ owner }) => owner === person))),
		);
	},
});

const One = query("one", {
	payload: { id: Schema.Number },
	*run({ id }) {
		const { findById } = yield* noteRepository;
		return yield* reading(
			`note ${id}`,
			Effect.map(Effect.orDie(findById(id)), ({ text }) => text),
		);
	},
});

const OfDay = query("ofDay", {
	payload: { day: Schema.Number, owner: Schema.String },
	*run({ day, owner }) {
		const { findMany } = yield* noteRepository;
		return yield* reading(`${owner}'s day ${day}`, Effect.map(findMany({ ...byId, where: { day, owner } }), texts));
	},
});

const Wall = query("wall", {
	*run() {
		const { findMany } = yield* noteRepository;
		return yield* reading("the wall", Effect.map(findMany(byId), texts));
	},
});

const Lists = query("lists", {
	*run() {
		const person = yield* caller;
		if ((yield* Readings).broken.has("my lists")) {
			return yield* new NotFound({ message: "Your lists are being moved" });
		}
		const joined = yield* (yield* membershipRepository).findMany({ ...byId, where: { person } });
		const { findMany } = yield* noteRepository;
		return yield* reading(
			`${person}'s lists`,
			Effect.map(
				Effect.forEach(joined, ({ list }) => findMany({ ...byId, where: { list } })),
				(rows) => texts(rows.flat()),
			),
		);
	},
});

const Shared = query("shared", {
	payload: { list: Schema.String },
	*run({ list }) {
		const rows = readSql`
			select n.text from notes n join memberships m on m.list = n.list
			where n.list = ${notes.bucket.list(list)} and m.person = ${memberships.bucket.person(yield* caller)} order by n.id`;
		return yield* reading(`${list} by SQL`, Effect.map(Effect.flatMap(rows, decodeTexts), texts));
	},
});

const Unmarked = query("unmarked", {
	*run() {
		const rows = SqlClient.SqlClient.use((sql) => sql`select text from notes order by id`);
		return yield* reading("unmarked SQL", Effect.map(Effect.flatMap(rows, decodeTexts), texts));
	},
});

export const queries = [Of, All, Mine, One, OfDay, Wall, Lists, Shared, Unmarked] as const;

const plain = { rejections: {}, success: Schema.String } as const;
const personal = { rejections: { Unauthorized }, success: Schema.String } as const;
export const queryWire = {
	all: plain,
	lists: { rejections: { NotFound, Unauthorized }, success: Schema.String },
	mine: personal,
	of: plain,
	ofDay: plain,
	one: plain,
	shared: personal,
	unmarked: plain,
	wall: plain,
} as const;
