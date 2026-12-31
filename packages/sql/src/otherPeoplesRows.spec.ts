import { Effect, Option } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { anyone } from "#anyone.ts";
import { attempt } from "#test/outcome.ts";
import { cooked, fourPots, kitchen } from "#test/sharedKitchen.ts";
import { unchecked } from "#test/unchecked.ts";

const { curry, dal, soup, stew } = cooked;
const BY_ID = { direction: "asc", field: "id" } as const;
const ids = Effect.map((rows: readonly { readonly id: string }[]) => rows.map(({ id }) => id).join(" "));

kitchen.it(
	"every way to read the pots shows alice hers, the home those of the home, and an administrator all of them",
	[fourPots],
	function* ({ pots }) {
		const lists = [
			["alice", { owner: "alice" }, "curry dal", 2],
			["alice and bob by name", { owner: { in: ["alice", "bob"] } }, "curry dal soup stew", 4],
			["the home", { home: "hill" }, "curry stew", 2],
			["what alice has in the home", { home: "hill", owner: "alice" }, "curry", 1],
			["anyone", { owner: anyone }, "curry dal soup stew", 4],
			["anyone's in the home", { home: "hill", owner: anyone }, "curry stew", 2],
			["nobody in a list of no people", { owner: { in: [] } }, "", 0],
		] as const;

		for (const [who, where, shown, count] of lists) {
			yield* outcomes([
				[`findMany for ${who}`, () => ids(pots.findMany({ orderBy: BY_ID, where })), shown],
				[`count for ${who}`, () => pots.count({ where }), count],
				[
					`latestPerGroup for ${who}`,
					() =>
						Effect.map(ids(pots.latestPerGroup({ limit: 9, orderBy: [BY_ID], partitionBy: ["id"], where })), (row) =>
							row.split(" ").toSorted().join(" "),
						),
					shown,
				],
				[
					`aggregate for ${who}`,
					() => ids(pots.aggregate({ aggregates: { pots: { count: "*" } }, groupBy: ["id"], orderBy: [BY_ID], where })),
					shown,
				],
			]);
		}
	},
);

kitchen.it("bob finds, changes, takes over and deletes no pot of alice, even when he sends its id", [fourPots], function* ({ pots }) {
	const stolen = { ...curry, name: "Mine", owner: "bob" };
	yield* outcomes([
		["find", () => attempt(pots.findById({ id: "curry", owner: "bob" })), "failed with no such row"],
		["insertOrFind", () => attempt(pots.insertOrFind(stolen)), "failed with no such row"],
		["update", () => attempt(pots.update(stolen, { onMissing: "fail" })), "failed with no such row"],
		["updateVoid", () => pots.updateVoid(stolen, { columns: ["name"] }), undefined],
		["upsert", () => attempt(pots.upsert(stolen, { updateColumns: ["name"] })), "died with no such row"],
		["upsertMany", () => attempt(pots.upsertMany([{ ...soup, name: "Hot soup" }, stolen], { updateColumns: ["name"] })), "died with no such row"],
		["delete", () => pots.delete({ id: "curry", owner: "bob" }), undefined],
	]);

	yield* outcomes([
		["alice's pot", () => pots.findById({ id: "curry", owner: "alice" }), curry],
		["bob's pots", () => pots.findMany({ orderBy: BY_ID, where: { owner: "bob" } }), [soup, stew]],
	]);
});

kitchen.it(
	"bob finds, changes, takes over and deletes no wish of a home he does not live in, even when he sends its id",
	[fourPots],
	function* ({ wishes }) {
		const pan = yield* wishes.insert({ home: "hill", id: "pan", name: "Pan" });
		const stolen = { ...pan, home: "lake", name: "Mine" };
		yield* outcomes([
			["find", () => attempt(wishes.findById({ home: "lake", id: "pan" })), "failed with no such row"],
			["insertOrFind", () => attempt(wishes.insertOrFind(stolen)), "failed with no such row"],
			["update", () => attempt(wishes.update(stolen, { onMissing: "fail" })), "failed with no such row"],
			["upsert", () => attempt(wishes.upsert(stolen, { updateColumns: ["name"] })), "died with no such row"],
			["delete", () => wishes.delete({ home: "lake", id: "pan" }), undefined],
			["delete by the id alone", () => attempt(unchecked(wishes.delete)({ id: "pan" })), "failed with schema error at where.home"],
			["the wish", () => wishes.findMany({ where: { home: "hill" } }), [pan]],
		]);
	},
);

kitchen.it("a wish that belongs to no home is deleted without reaching for anyone's", [], function* ({ wishes }) {
	yield* wishes.insertMany([
		{ home: null, id: "pan", name: "Pan" },
		{ home: null, id: "pot", name: "Pot" },
	]);
	yield* wishes.delete({ home: null, id: "pan" });

	yield* outcomes([["wishes", () => ids(wishes.findMany({ where: { home: anyone } })), "pot"]]);
});

kitchen.it("bob reads and changes no draft of alice, whose name the server holds as an option", [], function* ({ drafts }) {
	const alices = yield* drafts.insert({ id: "1", name: "Soup", owner: Option.some("alice") });
	const bobs = { id: "1", name: "Mine", owner: Option.some("bob") };
	yield* outcomes([
		["find without a name", () => attempt(unchecked(drafts.findMany)()), "failed with schema error at where.owner"],
		["update", () => attempt(drafts.update(bobs, { onMissing: "fail" })), "failed with no such row"],
		["upsert", () => attempt(drafts.upsert(bobs, { updateColumns: ["name"] })), "died with no such row"],
		["alice's update", () => drafts.update({ ...alices, name: "Dal" }, { columns: ["name"] }), { ...alices, name: "Dal" }],
	]);
});

kitchen.it("an id that got lost on the way deletes and brings back nothing", [fourPots], function* ({ keptPots, pots, wishes }) {
	const lost = { id: undefined, owner: "alice" };
	yield* keptPots.delete({ owner: "alice" });

	yield* outcomes([
		["delete", () => attempt(unchecked(pots.delete)(lost)), "failed with schema error at where.id"],
		["delete a wish", () => attempt(unchecked(wishes.delete)({ home: "hill", id: undefined })), "failed with schema error at where.id"],
		["restore", () => attempt(unchecked(keptPots.restore)(lost)), "failed with schema error at where.id"],
		["alice's pots", () => pots.count({ where: { owner: "alice" } }), 2],
	]);
});

kitchen.it("an upsert hands a pot over only when it says that the pot may be anyone's", [fourPots], function* ({ pots }) {
	const taken = { ...curry, owner: "bob" };
	yield* outcomes([["bob sends its id", () => attempt(pots.upsert(taken, { updateColumns: ["name", "owner"] })), "died with no such row"]]);
	yield* pots.upsert(taken, { updateColumns: ["owner"], updateWhere: { owner: anyone } });

	yield* outcomes([
		["alice's pots", () => pots.findMany({ where: { owner: "alice" } }), [dal]],
		["the pot", () => pots.findById({ id: "curry", owner: "bob" }), { ...curry, owner: "bob" }],
	]);
});

kitchen.it("a deleted pot is listed for its own cook and comes back for nobody else", [fourPots], function* ({ keptPots }) {
	yield* keptPots.delete({ id: "curry", owner: "alice" });

	yield* outcomes([
		["bob's deleted pots", () => ids(keptPots.recentlyDeleted({ where: { owner: "bob" } })), ""],
		["bob takes it back", () => ids(keptPots.restore({ id: "curry", owner: "bob" })), ""],
		["alice's deleted pots", () => ids(keptPots.recentlyDeleted({ where: { owner: "alice" } })), "curry"],
		["alice takes it back", () => ids(keptPots.restore({ id: "curry", owner: "alice" })), "curry"],
	]);
});

kitchen.it("a filter whose types were lost and that names nobody reaches no pot", [fourPots], function* ({ keptPots, pots, wishes }) {
	const refused = "failed with schema error at where.owner";
	const filters: readonly (readonly [string, object | undefined])[] = [
		["no filter", undefined],
		["only a name", { name: "Dal" }],
		["an owner that is missing", { name: "Dal", owner: undefined }],
		["a home without an owner", { home: "hill", owner: undefined }],
		["pots that are in no home", { home: null }],
	];

	for (const [name, where] of filters) {
		yield* outcomes([
			[`${name}: findMany`, () => attempt(unchecked(pots.findMany)({ where })), refused],
			[`${name}: delete`, () => attempt(unchecked(pots.delete)(where ?? { id: "dal" })), refused],
			[`${name}: recentlyDeleted`, () => attempt(unchecked(keptPots.recentlyDeleted)({ where })), refused],
		]);
	}
	yield* outcomes([
		["wishes of no home", () => attempt(unchecked(wishes.findMany)({})), "failed with schema error at where.home"],
		["pots afterwards", () => pots.count({ where: { owner: anyone } }), 4],
	]);
});

kitchen.it("a screen wakes up only for the pots it shows", [fourPots], function* ({ listened, pots }) {
	yield* outcomes([
		["alice's pots listen on", () => listened(pots.findMany({ where: { owner: "alice" } })), ['["bucket","pots","owner","alice"]']],
		["the home's pots listen on", () => listened(pots.findMany({ where: { home: "hill" } })), ['["bucket","pots","home","hill"]']],
		["one pot listens on", () => listened(pots.findById({ id: "dal", owner: "alice" })), ["row dal"]],
		["all pots listen on", () => listened(pots.findMany({ where: { owner: anyone } })), ["pots"]],
	]);
});

kitchen.it("own SQL takes anyone where a person's id would stand", [fourPots], function* ({ sql }) {
	yield* outcomes([["pots", () => sql`select count(*)::int as pots from pots where ${anyone} and home is null`, [{ pots: 2 }]]]);
});
