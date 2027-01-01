import { DateTime, Effect, Option } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserContractOf, rejectionsOf } from "#test/generatedText.ts";
import { NOTES_CLIENT } from "#test/generateVerbs.ts";
import { everyWireShape } from "#test/generatorGivens.ts";
import { generatedOnce, project } from "#test/project.ts";

const MILLISECONDS = Date.UTC(2026, 10, 10, 9, 30, 15, 123);

const BARE_STATS = {
	archived: false,
	busy: true,
	bytes: 9_007_199_254_740_993n,
	check: { ok: false, reason: "ü\u0000\n" },
	checkedAt: DateTime.makeUnsafe(MILLISECONDS),
	confirmed: true,
	count: Number.NaN,
	events: [
		{ id: 1, kind: "created" },
		{ at: new Date(MILLISECONDS), id: 2, kind: "deleted" },
	],
	frozenWords: {},
	ids: [],
	latest: null,
	leftover: {},
	level: 3,
	nothing: null,
	pair: ["", 1],
	range: [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
	status: "draft",
	unset: undefined,
	words: { "": 1, "a b": Number.POSITIVE_INFINITY },
	zone: DateTime.zoneMakeNamedUnsafe("Asia/Tokyo"),
};

const FULL_STATS = {
	...BARE_STATS,
	bytes: -18_446_744_073_709_551_616n,
	check: { count: Number.MAX_SAFE_INTEGER, ok: true },
	count: 0.1,
	events: [],
	flag: false,
	ids: [2, 1, 2],
	latest: "Plan",
	review: "open",
	reviewedAt: new Date(MILLISECONDS),
	status: "published",
	words: {},
};

const LISTED = { createdAt: new Date(MILLISECONDS), id: 1, pinned: true, tags: ["b", "a", "b"], title: "Plan" };

const DOCUMENT = { blocks: [{ level: 2, text: "ü\u0000\n" }, null, true, -1.5], empty: {}, title: "Plan" };

const READING = { day: "today", pulse: 61 };

project.it(
	"every value an operation returns arrives in the browser equal and of its own class, a value outside its type is not sent, and the application type-checks with its generated files",
	[everyWireShape, generatedOnce],
	function* ({ compiles, instanceOf, receives }) {
		const card = yield* instanceOf("src/modules/notes/model.ts", "NoteCard", { id: 1, title: "Plan" });
		const reading = yield* instanceOf("src/modules/readings/reading.ts", "Reading", READING);
		const sent = [
			["stats without its optional keys", "notes", "stats", BARE_STATS],
			["stats with every optional key", "notes", "stats", FULL_STATS],
			["an empty list", "notes", "list", []],
			["a list of notes without and with a summary", "notes", "list", [LISTED, { ...LISTED, summary: "" }]],
			["no note from get", "notes", "get", Option.none()],
			["the summary struct", "notes", "summary", { id: 1, title: "Plan" }],
			["nothing from remove", "notes", "remove", undefined],
			["a NoteCard from create", "notes", "create", card],
			["a NoteCard inside get's Option", "notes", "get", Option.some(card)],
			["an item id", "catalog", "item", 7],
			["an item code", "catalog", "code", "item-a b"],
			["a lookup that finds an item code", "catalog", "lookup", "item-a"],
			["a lookup that finds none", "catalog", "lookup", "none"],
			["a day, branded in a package that the operation names no schema of", "catalog", "reached", "2026-11-10"],
			["spans of days from the same package", "catalog", "reserved", { mine: null, taken: [{ from: "2026-11-10", to: "2026-11-12" }] }],
			["a slug", "catalog", "slug", "slug-a"],
			["a stored total", "catalog", "stored", { parts: [1, 2.5], total: 3.5 }],
			["a blob of JSON", "catalog", "attachment", { kind: ["a", 1, null, true] }],
			["a price", "catalog", "price", { cents: 250 }],
			["a price through the operations' own alias", "catalog", "handPrice", { cents: 99 }],
			["the root node", "catalog", "node", "root"],
			["a named node", "catalog", "node", "node-a"],
			["one of two objects written in place", "catalog", "invitation", { name: "Tea", state: "open" }],
			["the other of them", "catalog", "invitation", { state: "over", why: "expired" }],
			["links to no parent", "catalog", "links", { parent: null }],
			["links to a parent and a child", "catalog", "links", { child: "node-b", parent: "trash" }],
			["prices keyed by item code", "catalog", "prices", { "item-": Number.POSITIVE_INFINITY, "item-a": 2.5 }],
			["no prices", "catalog", "prices", {}],
			["a blank record", "catalog", "blank", {}],
			["empty objects", "catalog", "empties", { keyless: {}, object: {}, partial: {}, unmarked: {} }],
			["a JSON document", "catalog", "document", DOCUMENT],
			["a JSON string", "catalog", "document", "Plan"],
			["JSON null", "catalog", "document", null],
			["JSON settings", "catalog", "settings", { theme: "dark", widths: [1, 2] }],
			["a JSON history", "catalog", "history", [DOCUMENT, "x", 0]],
			["a string answer and a number score", "catalog", "answer", { answer: "yes", score: 0.5 }],
			["a boolean answer, a true score and a note", "catalog", "answer", { answer: false, note: { seen: true }, score: true }],
			["a NaN score", "catalog", "answer", { answer: "", score: Number.NaN }],
			["readings in an object and in an array", "readings", "latest", { history: [reading], latest: reading }],
			["a stored credential's public fields", "credentials", "holder", { id: 1, owner: "alice" }],
		] as const;
		const refused = [
			["an event at an invalid Date", "notes", "stats", { ...BARE_STATS, events: [{ at: new Date(Number.NaN), id: 2, kind: "deleted" }] }],
			["a code outside its template", "catalog", "code", "other"],
			["a lookup outside the code's template and none", "catalog", "lookup", "other"],
			["a stored total its guard rejects", "catalog", "stored", { parts: [], total: "3" }],
			["a stored total holding a NaN", "catalog", "stored", { parts: [Number.NaN], total: 0 }],
			["a blob holding a NaN", "catalog", "attachment", { count: Number.NaN }],
			["a span that ends before it starts", "catalog", "reserved", { mine: { from: "2026-11-12", to: "2026-11-10" }, taken: [] }],
			["a slug outside its template", "catalog", "slug", "other"],
			["a node id outside its names and template", "catalog", "node", "other"],
			["a price keyed outside the code's template", "catalog", "prices", { "item-a": 1, other: 2 }],
			["a NaN inside JSON", "catalog", "document", { count: Number.NaN }],
			["an infinity inside JSON", "catalog", "history", [Number.POSITIVE_INFINITY]],
		] as const;
		const received: Record<string, unknown> = {};
		for (const [label, module, operation, value] of [...sent, ...refused]) {
			received[label] = yield* receives(module, operation, value);
		}

		expect(received).toStrictEqual({
			...Object.fromEntries(sent.map(([label, , , value]) => [label, value])),
			...Object.fromEntries(refused.map(([label]) => [label, "cannot be encoded"])),
		});
		yield* outcomes([
			["a count of -0, which JSON does not have", () => receives("notes", "stats", { ...BARE_STATS, count: -0 }), { count: 0 }],
			["type check", () => compiles(), "compiles cleanly"],
		]);
	},
);

project.it(
	"the generated client tells the browser what it may call, what each call can be refused with and what is sensitive, and nothing of the server's keys, stored digests or infrastructure",
	[everyWireShape, generatedOnce],
	function* ({ generatedFile, marksOf }) {
		const notes = yield* generatedFile(NOTES_CLIENT);
		const credentials = yield* generatedFile("src/generated/modules/credentials/credentials.ts");

		expect(browserContractOf(notes)).toStrictEqual([
			"export const Notes = clientContract({",
			'\tcommands: ["create", "pin", "remove", "rename"],',
			"\tmiddleware: NotesCaller,",
			'\tname: "notes",',
			"\tpayloads: {",
			"\t\tcreate: NoteFields,",
			"\t\tget: { id: Schema.Number },",
			"\t\tpin: { id: Schema.Number },",
			"\t\tremove: { id: Schema.Number },",
			"\t\trename: { id: Schema.Number, title: Schema.String, version: Schema.Number },",
			"\t\tsummary: { id: Schema.Number },",
			"\t},",
			'\tqueries: ["get", "list", "recent", "stats", "summary"],',
			"\twire: notesWire,",
			"});",
		]);
		yield* outcomes([
			[
				"the notes' rejections, each the class that run raises",
				rejectionsOf(notes),
				{
					create: ["TitleTaken from #modules/notes/model.ts"],
					get: ["NoteMissing from #modules/notes/model.ts"],
					list: ["Unauthorized from @shivaedev/errors/taxonomy.ts"],
					pin: ["SchemaError from #modules/notes/model.ts"],
					recent: [],
					remove: ["NoteMissing from #modules/notes/archive.ts"],
					rename: ["Conflict from @shivaedev/errors/taxonomy.ts"],
					stats: [],
					summary: [],
				},
			],
			[
				"the rejections of operations that read a repository",
				() => Effect.map(generatedFile("src/generated/modules/shelves/shelves.ts"), rejectionsOf),
				{ count: [], locks: [] },
			],
			["the sensitive fields of a reading", () => marksOf("readings", "latest"), ["pulse"]],
			["the password a sign-in sends", credentials, expect.stringContaining("password: Schema.RedactedFromValue(Schema.String)")],
			["the credentials client", credentials, expect.not.stringContaining("digest")],
		]);
	},
);
