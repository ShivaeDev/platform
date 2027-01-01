import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { keepDeleted } from "#keepDeleted.ts";
import { owner } from "#owner.ts";
import { makeRepository } from "#repository.ts";
import { sharedWith } from "#sharedWith.ts";
import { listened } from "#test/records.ts";
import { sqlStory } from "#test/sqlStory.ts";

export class Pot extends Model.Class<Pot>("Pot")({
	home: sharedWith(bucket(Schema.NullOr(Schema.String))),
	id: Schema.String,
	name: Schema.String,
	owner: owner(bucket(Schema.String), { groupLosesIt: true }),
}) {}
export class Wish extends Model.Class<Wish>("Wish")({ home: sharedWith(Schema.NullOr(Schema.String)), id: Schema.String, name: Schema.String }) {}
// The owner may be missing, reaches the server as an Option, and never changes.
export class Draft extends Model.Class<Draft>("Draft")({
	id: Schema.String,
	name: Schema.String,
	owner: Model.FieldExcept(["update"])(Schema.OptionFromNullOr(owner(Schema.String))),
}) {}
export class Tag extends Model.Class<Tag>("Tag")({ id: Schema.String, name: Schema.String }) {}

const homes = { home: Schema.String, owner: Schema.String };

// The phone chooses the id of a pot, so nothing but the server keeps Bob from sending the id of Alice's.
export const kitchen = sqlStory({
	name: "a kitchen with pots of one's own and pots of the whole home",
	repositories: Effect.all({
		drafts: makeRepository(Draft, { conflictColumns: ["id"], tableName: "drafts" }),
		keptPots: makeRepository(Pot, { collection: collection("kept_pots", Schema.String, homes), keepsDeleted: true }),
		pots: makeRepository(Pot, { collection: collection("pots", Schema.String, homes), conflictColumns: ["id"] }),
		tags: makeRepository(Tag, { tableName: "tags" }),
		wishes: makeRepository(Wish, { conflictColumns: ["id"], tableName: "wishes" }),
	}),
	tables: `create table pots (id text primary key, name text not null, owner text not null, home text);
		create table kept_pots (id text primary key, name text not null, owner text not null, home text);
		create table wishes (id text primary key, name text not null, home text);
		create table drafts (id text primary key, name text not null, owner text);
		create table tags (id text primary key, name text not null)`,
	verbs: { listened },
});

const curry = { home: "hill", id: "curry", name: "Curry", owner: "alice" };
const dal = { home: null, id: "dal", name: "Dal", owner: "alice" };
const stew = { home: "hill", id: "stew", name: "Stew", owner: "bob" };
const soup = { home: null, id: "soup", name: "Soup", owner: "bob" };
export const cooked = { curry, dal, soup, stew };

export const fourPots = kitchen.trait(
	"rows",
	"alice and bob each have one pot for their home and one of their own",
	({ repositories: { keptPots, pots } }) =>
		pots.insertMany([curry, dal, stew, soup]).pipe(Effect.andThen(keepDeleted("kept_pots")), Effect.andThen(keptPots.insertMany([curry, stew]))),
);
