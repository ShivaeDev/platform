import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { expect } from "vitest";
import { CommandPublication } from "@shivaedev/changes/commandPublication.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { migratePostgres } from "#migrations.ts";
import { elsewhere } from "#test/elsewhere.ts";
import { feed, rowKeys } from "#test/feed.ts";
import { attempt } from "#test/outcome.ts";
import { announceNames, transact } from "#transact.ts";

const { bucket, item } = rowKeys;

// Nineteen of these keys fill exactly 8,000 bytes, the first size that PostgreSQL refuses.
const WIDE_KEYS = [..."abcdefghijklmnopqrstuvwx"].map((letter) => `${letter}:${"é".repeat(208)}`);
const UNSENDABLE = "é".repeat(3998);

function sentFor(id: number) {
	return [`rows:${id}`, "rows", `["bucket","rows","list",${id * 10}]`];
}

feed.it("a saved row reaches every process once it has committed", [], function* ({ feedListens, rows: { insert } }) {
	const { heard, on, sent } = yield* feedListens({ "list 10": bucket.list(10), "list 20": bucket.list(20), "row 1": item(1) });

	yield* on(
		transact(
			Effect.gen(function* () {
				yield* insert({ id: 1, list: 10 });
				yield* outcomes([
					["heard before the commit", heard, []],
					["sent before the commit", sent, []],
				]);
			}),
		),
	);

	yield* outcomes([
		["heard", () => Effect.map(heard(), (names) => names.toSorted()), ["list 10", "row 1"]],
		["sent", sent, [expect.arrayContaining(sentFor(1))]],
	]);
});

feed.it("a local change wakes only the readers of its own process", [], function* ({ changed, feedListens }) {
	const lists = Object.fromEntries([10, 20, 30, 40].map((list) => [`list ${list}`, bucket.list(list)]));
	const { heard, on, sent } = yield* feedListens(lists);
	// A local key wakes its readers inside the process and a shared one through PostgreSQL, so either can come first.
	function heardSorted() {
		return Effect.map(heard(), (names) => names.toSorted());
	}

	yield* on(transact(Effect.andThen(changed(1, "local"), changed(2))));
	yield* outcomes([
		["heard", heardSorted, ["list 10", "list 20"]],
		["sent", sent, [sentFor(2)]],
	]);

	yield* on(transact(Effect.all([changed(3, "local"), changed(3), changed(4), changed(4, "local")])));
	yield* outcomes([
		["changes recorded both ways are heard once", heardSorted, ["list 30", "list 40"]],
		["and sent once", sent, [["rows:3", "rows", '["bucket","rows","list",30]', "rows:4", '["bucket","rows","list",40]']]],
	]);
});

feed.it("a change that rolls back is heard by nobody", [], function* ({ changed, feedListens }) {
	const { heard, on, sent } = yield* feedListens({ "row 1": item(1), "row 2": item(2), "row 3": item(3) });
	const rejected = Effect.all([changed(2, "local"), changed(3), Effect.fail(new Error("rejected"))]);

	yield* outcomes([
		["the transaction", () => attempt(on(transact(rejected))), "failed with rejected"],
		["heard", heard, []],
		["sent", sent, []],
		["a nested one", () => on(transact(Effect.andThen(changed(1), attempt(transact(rejected))))), "failed with rejected"],
		["heard after it", heard, ["row 1"]],
		["sent after it", sent, [sentFor(1)]],
	]);
});

feed.it("keys too wide for one NOTIFY travel in several", [], function* ({ feedListens }) {
	const { heard, on, sent } = yield* feedListens(Object.fromEntries(WIDE_KEYS.map((key) => [key, key])));

	yield* on(transact(announceNames(WIDE_KEYS)));

	yield* outcomes([
		["heard", heard, WIDE_KEYS],
		["sent", sent, [WIDE_KEYS.slice(0, 18), WIDE_KEYS.slice(18)]],
	]);
});

feed.it("a key that NOTIFY cannot carry fails its transaction", [], function* ({ feedListens, rows: { findMany, insert } }) {
	const { on, sent } = yield* feedListens();
	function saveAnnouncing(...keys: readonly unknown[]) {
		return () => attempt(on(transact(Effect.andThen(insert({ id: 1, list: 10 }), announceNames(keys)), { onSqlError: ({ reason }) => reason })));
	}

	yield* outcomes([
		[
			"a key wider than one payload",
			saveAnnouncing("orders", UNSENDABLE),
			"failed with A PostgreSQL invalidation key exceeds the NOTIFY payload limit",
		],
		["a key that is an object", saveAnnouncing({ id: 1 }), "failed with PostgreSQL invalidation keys must be strings or finite numbers"],
		["sent", sent, []],
		["stored rows", () => findMany({}), []],
	]);
});

feed.it("a change outside a transaction reaches every process at once", [], function* ({ changed, errors, feedListens }) {
	const { heard, on, sent } = yield* feedListens({ "row 1": item(1), "row 2": item(2), "unsendable": UNSENDABLE });

	yield* outcomes([
		["a shared change", () => on(changed(1)), undefined],
		["heard", heard, ["row 1"]],
		["sent", sent, [sentFor(1)]],
		["a local change", () => on(changed(2, "local")), undefined],
		["heard after it", heard, ["row 2"]],
		["sent after it", sent, []],
		["a key that cannot be sent", () => on(announceNames([UNSENDABLE])), undefined],
		["it is still heard here", heard, ["unsendable"]],
		["sent after it", sent, []],
		["logged", () => errors(), [expect.stringContaining("exceeds the NOTIFY payload limit")]],
	]);
});

feed.it("an announcement on another database stays in this process", [], function* ({ feedListens }) {
	const { heard, on, sent } = yield* feedListens({ invoices: "invoices" });
	const other = yield* elsewhere();

	yield* on(other.on(transact(announceNames(["invoices"]))));

	yield* outcomes([
		["heard", heard, ["invoices"]],
		["sent", sent, []],
	]);
});

feed.it("a command's sync token follows its keys, so a client never believes it is up to date too early", [], function* ({ feedListens }) {
	const { heard, hostSends, on } = yield* feedListens({ orders: "orders" });
	const { publish } = yield* on(CommandPublication);
	const tab = { client: "tab-a", id: 1 };
	const command = on(publish(["orders"], tab));

	yield* outcomes([
		["a command", () => command, undefined],
		["heard", heard, ["orders", "sync token 1 of tab-a"]],
		["a command that changed nothing", () => on(publish([], tab)), undefined],
		["heard after it", heard, ["sync token 1 of tab-a"]],
		["heard before an outer commit", () => on(transact(Effect.andThen(command, heard()))), []],
		["and after it", heard, ["orders", "sync token 1 of tab-a"]],
		["a command that rolls back", () => attempt(on(transact(Effect.andThen(command, Effect.fail(new Error("rejected")))))), "failed with rejected"],
		["a token with a client that cannot exist", () => hostSends('{"sync":{"client":"two words","id":1}}'), undefined],
		["a token with a number that cannot exist", () => hostSends('{"sync":{"client":"tab-a","id":0}}'), undefined],
		["heard of the three", heard, []],
	]);
});

feed.it("a message that cannot be read makes every reader read again", [], function* ({ feedListens }) {
	const { heard, hostSends } = yield* feedListens();

	yield* hostSends('[{"id":1}]');

	expect(yield* heard()).toStrictEqual(["everything"]);
});

feed.it("a feed whose first LISTEN fails does not start", [], function* ({ feedListens }) {
	expect(yield* attempt(feedListens({}, ""))).toBe("failed with sql syntax error (SQLSTATE 42601)");
});

feed.it("a migration's writes are heard after its batch commits", [], function* ({ feedListens, rows: { findMany, insertVoid } }) {
	const { heard, on } = yield* feedListens({ "row 1": item(1), "row 2": item(2) });
	const seed = Effect.gen(function* () {
		yield* insertVoid({ id: 1, list: 10 });
		expect(yield* heard()).toStrictEqual([]);
	});
	const rejected = Effect.andThen(insertVoid({ id: 2, list: 20 }), Effect.fail(new Error("rejected")));
	function migrate(migrations: Readonly<Record<string, typeof seed | typeof rejected>>) {
		return () => attempt(on(migratePostgres({ loader: Migrator.fromRecord(migrations) })));
	}

	yield* outcomes([
		["a migration", migrate({ "1_seed": seed }), [[1, "seed"]]],
		["heard", heard, ["row 1"]],
		[
			"a failing one",
			migrate({ "1_seed": seed, "2_rejected": rejected }),
			'failed with failed migration: Migration "2_rejected" failed, caused by rejected',
		],
		["heard after it", heard, []],
		["stored rows", () => findMany({}), [{ id: 1, list: 10 }]],
	]);
});
