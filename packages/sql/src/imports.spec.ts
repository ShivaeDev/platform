import { Array as Arr, Option } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accountOne, imports, metersRead, wideRow } from "#test/imports.ts";
import { attempt } from "#test/outcome.ts";
import { unchecked } from "#test/unchecked.ts";

const retry = { amount: 99, email: "retry@example.test", key: "one", origin: "retry" };
const two = { amount: 10, email: "two@example.test", key: "two", origin: "import" };

imports.it(
	"a repeated import adds what is new, keeps what is stored, and replaces only the column it lists",
	[accountOne],
	function* ({ accounts, sql }) {
		const stored = { amount: "52", email: "one@example.test", origin: "import" };

		yield* outcomes([
			["insertOrIgnore of a new account", () => accounts.insertOrIgnore(two), Option.some({ ...two, id: 2 })],
			["insertOrIgnore of a stored account", () => accounts.insertOrIgnore(retry), Option.none()],
			["account one", () => sql`select amount, email, origin from accounts where key = 'bank:one'`, [stored]],
			[
				"upsert of the amount",
				() => accounts.upsert(retry, { updateColumns: ["amount"] }),
				{ inserted: false, row: { ...stored, amount: 99, id: 1, key: "one" } },
			],
			["account one", () => sql`select amount, email, origin from accounts where key = 'bank:one'`, [{ ...stored, amount: "99" }]],
			["amounts found by the key", () => accounts.findMany({ select: ["amount"], where: { key: "one" } }), [{ amount: 99 }]],
		]);
	},
);

imports.it("a new account with a taken email fails instead of being ignored", [accountOne], function* ({ accounts }) {
	const taken = "failed with unique violation (SQLSTATE 23505)";
	const account = { ...two, email: "one@example.test" };

	yield* outcomes([
		["insertOrIgnore", () => attempt(accounts.insertOrIgnore(account)), taken],
		["upsert", () => attempt(accounts.upsert(account, { updateColumns: ["amount"] })), taken],
	]);
});

const BY_SEQUENCE = { direction: "asc", field: "sequence" } as const;

imports.it("1,001 rows of 71 columns are stored in order, although one statement cannot carry them", [], function* ({ wide }) {
	const rows = Arr.makeBy(1001, wideRow);

	yield* outcomes([
		["stored rows", () => wide.insertMany(rows), rows],
		["last row", () => wide.findById(1000), wideRow(1000)],
	]);
});

imports.it("an import adds only new readings, fills a note it does not have, and can replace the amounts", [metersRead], function* ({ readings }) {
	const again = { amount: 60, label: "again", sequence: 1, source: "meter" };

	yield* outcomes([
		["nothing to import", () => readings.insertMany([]), []],
		[
			"insertManyOrIgnore",
			() =>
				readings.insertManyOrIgnore([
					{ amount: 1, label: "new", sequence: 4, source: "meter" },
					{ amount: 99, label: "new", sequence: 1, source: "meter" },
					{ amount: 2, label: "new", note: null, sequence: 5, source: "meter" },
				]),
			[
				{ amount: 1, label: "new", note: "default note", sequence: 4 },
				{ amount: 2, label: "new", note: null, sequence: 5 },
			],
		],
		[
			"upsertMany",
			() => readings.upsertMany([{ amount: 3, label: "again", sequence: 6, source: "meter" }, again], { updateColumns: ["amount"] }),
			[
				{ inserted: true, row: { amount: 3, label: "again", note: "default note", sequence: 6 } },
				{ inserted: false, row: { amount: 60, label: "original", note: "default note", sequence: 1 } },
			],
		],
		[
			"an upsert of a note the reading does not bring",
			() => attempt(readings.upsert(again, { updateColumns: ["note"] })),
			"failed with schema error at note",
		],
		[
			"amounts",
			() => readings.findMany({ orderBy: BY_SEQUENCE, select: ["amount"], where: { source: "meter" } }),
			[60, 53, 54, 1, 2, 3].map((amount) => ({ amount })),
		],
	]);
});

imports.it("one bad row undoes the whole batch, the 1,000 rows before it too", [], function* ({ readings }) {
	const rows = Arr.makeBy(1001, (sequence) => ({ amount: sequence === 1000 ? -1 : sequence, label: "original", sequence, source: "meter" }));
	const failed = "failed with constraint error (SQLSTATE 23514)";

	yield* outcomes([
		["insertMany", () => attempt(readings.insertMany(rows)), failed],
		["insertManyOrIgnore", () => attempt(readings.insertManyOrIgnore(rows)), failed],
		["upsertMany", () => attempt(readings.upsertMany(rows, { updateColumns: ["amount"] })), failed],
		["readings", () => readings.count({}), 0],
	]);
});

imports.it("a meter reading with a two-part key is read, changed and deleted alone", [metersRead], function* ({ readings }) {
	const first = { amount: 80, label: "changed", sequence: 1, source: "meter" };
	const second = { amount: 60, label: "new", sequence: 2, source: "meter" };

	yield* outcomes([
		["read", () => readings.findById({ sequence: 2, source: "meter" }), { amount: 53, label: "original" }],
		["read by half a key", () => attempt(unchecked(readings.findById)({ source: "meter" })), "failed with schema error at sequence"],
		["insertOrIgnore of a stored key", () => readings.insertOrIgnore(first), Option.none()],
		[
			"upsert of the amount",
			() => readings.upsert(second, { updateColumns: ["amount"] }),
			{ inserted: false, row: { amount: 60, label: "original" } },
		],
		["update", () => readings.updateVoid(first), undefined],
		["delete", () => readings.delete({ sequence: 3, source: "meter" }), undefined],
		["delete if it has another label", () => readings.delete({ label: "original", sequence: 1, source: "meter" }), undefined],
		[
			"readings",
			() =>
				readings.findMany({
					orderBy: [
						{ direction: "asc", field: "source" },
						{ direction: "asc", field: "sequence" },
					],
				}),
			[
				{ amount: 80, label: "changed", sequence: 1, source: "meter" },
				{ amount: 60, label: "original", sequence: 2, source: "meter" },
				{ amount: 55, label: "original", sequence: 1, source: "other" },
			],
		],
	]);
});
