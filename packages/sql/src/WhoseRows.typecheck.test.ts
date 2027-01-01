import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { expectTypeOf } from "vitest";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { anyone } from "#anyone.ts";
import { owner } from "#owner.ts";
import { makeRepository } from "#repository.ts";
import { sharedWith } from "#sharedWith.ts";
import { Pot, Tag, Wish } from "#test/sharedKitchen.ts";
import { tupleIn } from "#tupleIn.ts";
import type { OwnerColumn, WhoseColumn } from "#WhoseColumn.ts";

class Marks extends Model.Class<Marks>("Marks")({
	annotated: owner(Schema.String).annotate({ title: "x" }),
	branded: owner(Schema.String).pipe(Schema.brand("User")),
	bucketed: bucket(owner(Schema.String)),
	checked: owner(Schema.String).check(Schema.isMinLength(1)),
	inOption: Model.FieldOption(owner(Schema.String)),
	inUnion: Schema.NullOr(owner(Schema.String)),
	keyed: owner(Schema.String).annotateKey({ title: "x" }),
	list: sharedWith(Schema.Int).annotate({ title: "x" }),
	nullable: owner(Schema.NullOr(Schema.String)),
	nullBrand: Schema.NullOr(owner(Schema.String).pipe(Schema.brand("User"))),
	optional: Schema.optional(owner(Schema.String)),
	plain: Schema.String,
	transformed: owner(Schema.String).pipe(Schema.decodeTo(Schema.String.pipe(Schema.brand("User")))),
}) {}
expectTypeOf<OwnerColumn<typeof Marks>>().toEqualTypeOf<Exclude<keyof (typeof Marks)["fields"], "list" | "plain">>();
expectTypeOf<WhoseColumn<typeof Marks>>().toEqualTypeOf<Exclude<keyof (typeof Marks)["fields"], "plain">>();

class Loan extends Model.Class<Loan>("Loan")({ borrower: owner(Schema.String), home: sharedWith(Schema.String), id: Schema.String }) {}

const { id } = { id: "curry" };
const lost: { readonly home?: string; readonly owner?: string } = {};
const mine = { owner: "alice" };
const orderBy = [{ direction: "asc", field: "id" }] as const;

const program = Effect.gen(function* () {
	const pots = yield* makeRepository(Pot, { conflictColumns: ["id"], tableName: "pots" });
	const { recentlyDeleted, restore } = yield* makeRepository(Pot, { keepsDeleted: true, tableName: "pots" });
	const wishes = yield* makeRepository(Wish, { tableName: "wishes" });
	const tags = yield* makeRepository(Tag, { tableName: "tags" });

	pots.findMany({ where: mine });
	// @ts-expect-error A name that may be undefined would find all of alice's pots.
	pots.findMany({ where: { ...mine, name: lost.owner } });
	pots.findMany({ where: { owner: { in: ["alice", "bob"] } } });
	pots.findMany({ where: { home: "hill" } });
	pots.findMany({ where: { owner: anyone } });
	pots.findMany({ where: { ...tupleIn(Pot, ["id", "name"], [["curry", "Curry"]], { id: "text", name: "text" }), owner: anyone } });
	pots.findOne({ where: { id, ...mine } });
	pots.count({ where: mine });
	pots.aggregate({ aggregates: { all: { count: "*" } }, groupBy: ["name"], where: mine });
	pots.latestPerGroup({ limit: 1, orderBy, partitionBy: ["name"], where: mine });
	pots.findById({ id, ...mine });
	pots.update({ id, name: "Dal", ...mine }, { columns: ["name"] });
	pots.delete({ id, ...mine });
	pots.delete({ home: "hill" });
	recentlyDeleted({ where: mine });
	restore({ id, ...mine });
	wishes.findMany({ where: { home: { in: ["hill"] } } });
	wishes.findMany({ where: { home: anyone } });
	wishes.findById({ home: "hill", id });
	wishes.update({ home: "hill", id, name: "Pan" }, { columns: ["name"] });
	wishes.delete({ home: "hill", id });
	tags.findMany();

	// @ts-expect-error A home would lose the loan with the borrower's account, and nobody said that it may.
	yield* makeRepository(Loan, { tableName: "loans" });
	// @ts-expect-error A list of rows that are somebody's says whose.
	pots.findMany();
	// @ts-expect-error A list of rows that are somebody's says whose.
	pots.findMany({});
	// @ts-expect-error Another condition does not say whose rows.
	pots.findMany({ where: { name: "Dal" } });
	// @ts-expect-error A person's id that may be missing would show everybody's rows.
	pots.findMany({ where: { owner: lost.owner } });
	// @ts-expect-error A home that may be missing would show everybody's rows.
	pots.findMany({ where: { home: lost.home } });
	// @ts-expect-error Naming the home does not excuse a person's id that may be missing.
	pots.findMany({ where: { home: "hill", owner: lost.owner } });
	// @ts-expect-error Everybody's private pots have no home.
	pots.findMany({ where: { home: null } });
	// @ts-expect-error A range does not name a person.
	pots.findMany({ where: { owner: { gt: "" } } });
	// @ts-expect-error Pairs of other columns do not say whose rows.
	pots.findMany({ where: tupleIn(Pot, ["id", "name"], [["curry", "Curry"]], { id: "text", name: "text" }) });
	// @ts-expect-error Anyone stands in the owner's place.
	pots.findMany({ where: { home: anyone } });
	// @ts-expect-error Anyone stands in the owner's place.
	pots.findMany({ where: { ...mine, name: anyone } });
	// @ts-expect-error Finding one says whose as well.
	pots.findOne({ where: { id } });
	// @ts-expect-error A count says whose as well.
	pots.count();
	// @ts-expect-error An aggregate says whose as well.
	pots.aggregate({ aggregates: { all: { count: "*" } }, groupBy: ["name"] });
	// @ts-expect-error The latest of each group say whose as well.
	pots.latestPerGroup({ limit: 1, orderBy, partitionBy: ["name"] });
	// @ts-expect-error One row is named with its owner, although the key is the id.
	pots.findById(id);
	// @ts-expect-error One row is named with its owner, although the key is the id.
	pots.findById({ id });
	// @ts-expect-error One row has one owner.
	pots.findById({ id, owner: anyone });
	// @ts-expect-error A change names the owner.
	pots.update({ id, name: "Dal" }, { columns: ["name"] });
	// @ts-expect-error A delete names the owner.
	pots.delete(id);
	// @ts-expect-error A delete names the owner.
	pots.delete({ id });
	// @ts-expect-error An id that may be missing would delete everything the person has.
	pots.delete({ id: lost.home, owner: "alice" });
	// @ts-expect-error An id that may be missing would bring back everything the person deleted.
	restore({ id: lost.home, owner: "alice" });
	// @ts-expect-error Deleted rows are somebody's as well.
	recentlyDeleted();
	// @ts-expect-error Deleted rows are somebody's as well.
	restore({ id });
	// @ts-expect-error Rows of a group say which.
	wishes.findMany();
	// @ts-expect-error Rows of a group say which.
	wishes.delete({ name: "Pan" });
	// @ts-expect-error One row of a group is named with the group, although the key is the id.
	wishes.findById(id);
	// @ts-expect-error One row belongs to one group.
	wishes.findById({ home: anyone, id });
	// @ts-expect-error A change names the group.
	wishes.update({ id, name: "Pan" }, { columns: ["name"] });
	// @ts-expect-error A delete names the group.
	wishes.delete({ id });
});
expectTypeOf(program).toBeObject();
