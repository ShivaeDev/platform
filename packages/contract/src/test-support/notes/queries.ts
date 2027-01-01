import { DateTime, Effect, Option, Schema } from "effect";
import { isAhead } from "@shivaedev/changes/isAhead.ts";
import { NotFound, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { query } from "#operation.ts";
import { isAdmin, listsReachable, mayRead, reading } from "#test/notes/Backstage.ts";
import { caller } from "#test/notes/caller.ts";
import { MembershipRepository, memberships, NoteRepository, notes } from "#test/notes/tables.ts";

const byId = { orderBy: { direction: "asc", field: "id" } } as const;
const NoteText = Schema.Struct({ text: Schema.String });

function texts(rows: readonly { readonly text: string }[]) {
	return rows.map(({ text }) => text).join(", ");
}

export const everyNote = reading(
	"every note",
	Effect.gen(function* () {
		const rows = yield* (yield* NoteRepository).findMany(byId);
		return rows.map(({ owner, text }) => `${owner}: ${text}`).join(", ");
	}),
);

export const Of = query("of", {
	payload: { owner: Schema.String },
	readPolicy: ({ owner }, viewer) => mayRead(owner, viewer),
	*run({ owner }) {
		const { findMany } = yield* NoteRepository;
		return yield* reading(`${owner}'s notes`, Effect.map(findMany({ ...byId, where: { owner } }), texts));
	},
});

const All = query("all", {
	readPolicy: (_payload, viewer) => isAdmin(viewer),
	reads: () => [notes.list],
	*run() {
		return yield* everyNote;
	},
});

// It names the caller's notes as what it follows, although it reads every note and sorts out the others itself.
const Mine = query("mine", {
	reads: (_payload, viewer) => Option.toArray(viewer).map(({ id }) => notes.bucket.owner(id)),
	*run() {
		const person = yield* caller;
		const { findMany } = yield* NoteRepository;
		return yield* reading(
			`${person}'s own notes`,
			Effect.map(findMany(byId), (rows) => texts(rows.filter(({ owner }) => owner === person))),
		);
	},
});

const One = query("one", {
	payload: { id: Schema.Number },
	*run({ id }) {
		const { findById } = yield* NoteRepository;
		return yield* reading(
			`note ${id}`,
			Effect.map(Effect.orDie(findById(id)), ({ text }) => text),
		);
	},
});

const Wall = query("wall", {
	*run() {
		const { findMany } = yield* NoteRepository;
		return yield* reading("the wall", Effect.map(findMany(byId), texts));
	},
});

const Lists = query("lists", {
	*run() {
		const person = yield* caller;
		yield* listsReachable(person);
		const joined = yield* (yield* MembershipRepository).findMany({ ...byId, where: { person } });
		const { findMany } = yield* NoteRepository;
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
		const rows = readSql(NoteText)`
			select n.text from notes n join memberships m on m.list = n.list
			where n.list = ${notes.bucket.list(list)} and m.person = ${memberships.bucket.person(yield* caller)} order by n.id`;
		return yield* reading(`${list} by SQL`, Effect.map(rows, texts));
	},
});

const Unmarked = query("unmarked", {
	*run() {
		return yield* reading("unmarked SQL", Effect.map(readSql(NoteText)`select text from notes order by id`, texts));
	},
});

const OFFERS = { eggs: "1970-01-01T00:01:00Z", flour: "1970-01-01T00:02:00Z" };

const Offers = query("offers", {
	reads: () => [],
	*run() {
		const open = yield* Effect.filter(Object.entries(OFFERS), ([, ends]) => isAhead(DateTime.makeUnsafe(ends)));
		return open.map(([offer]) => offer).join(", ");
	},
});

export const queries = [Of, All, Mine, One, Wall, Lists, Shared, Unmarked, Offers] as const;

const plain = { rejections: {}, success: Schema.String } as const;
const personal = { rejections: { Unauthorized }, success: Schema.String } as const;
export const queryWire = {
	all: plain,
	lists: { rejections: { NotFound, Unauthorized }, success: Schema.String },
	mine: personal,
	of: plain,
	offers: plain,
	one: plain,
	shared: personal,
	unmarked: plain,
	wall: plain,
} as const;
