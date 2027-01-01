import { DateTime, Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { json } from "#json.ts";
import { jsonb } from "#jsonb.ts";
import { makeRepository } from "#repository.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Profile extends Model.Class<Profile>("Profile")({
	details: jsonb(
		Schema.NullOr(
			Schema.Struct({
				amount: Schema.NumberFromString.check(Schema.isFinite()),
				routes: Schema.Array(Schema.Struct({ routeKey: Schema.String })),
			}),
		),
	),
	firstSeen: Schema.DateTimeUtcFromDate,
	id: Schema.NumberFromString,
	name: Schema.String,
	note: Schema.optionalKey(Schema.NullOr(Schema.String)),
	owner: bucket(Schema.String),
}) {}

// The names of its keys look like the operators of a filter.
class Rule extends Model.Class<Rule>("Rule")({
	id: Schema.Int,
	limits: jsonb(
		Schema.NullOr(
			Schema.Struct({
				gt: Schema.optionalKey(Schema.NumberFromString),
				in: Schema.optionalKey(Schema.Array(Schema.NumberFromString)),
				not: Schema.optionalKey(Schema.Null),
			}),
		),
	),
	name: Schema.String,
}) {}

const Message = Schema.NullOr(Schema.Record(Schema.String, Schema.Unknown));

class Turn extends Model.Class<Turn>("Turn")({ id: Schema.Int, indexed: jsonb(Message), message: json(Message), reply: json(Message) }) {}

export const draft = {
	details: { amount: 7, routes: [{ routeKey: "home" }] },
	firstSeen: DateTime.makeUnsafe("2026-10-01T00:00:00Z"),
	id: 1,
	name: "Draft",
	note: null,
	owner: "alice",
};

export const profiles = sqlStory({
	name: "JSON columns",
	repositories: Effect.all({
		profiles: makeRepository(Profile, { collection: collection("profiles", Schema.Number, { owner: Schema.String }) }),
		rules: makeRepository(Rule, { tableName: "rules" }),
		turns: makeRepository(Turn, { tableName: "turns" }),
	}),
	tables: `create table profiles (id text primary key, name text not null, note text, owner text not null, details jsonb, "firstSeen" timestamptz not null);
		create table rules (id integer primary key, name text not null, limits jsonb);
		create table turns (id integer primary key, message json, indexed jsonb, reply json)`,
	verbs: { answersWith: Schema.encodeEffect(Schema.toCodecJson(Turn)) },
});

export const draftStored = profiles.trait("rows", "alice's draft is profile 1", ({ repositories }) => repositories.profiles.insertVoid(draft));

export const rulesNamedAfterLimits = profiles.trait(
	"rows",
	"seven rules are named after their limits, whose numbers are stored as strings",
	({ sql }) => sql`insert into rules (id, name, limits) values
		(1, 'never set', null), (2, 'JSON null', 'null'), (3, 'gt 7', '{"gt":"7"}'), (4, 'gt 8', '{"gt":"8"}'),
		(5, 'in 7', '{"in":["7"]}'), (6, 'gt 7 in 7', '{"gt":"7","in":["7"]}'), (7, 'not null', '{"not":null}')`,
);

export const turnIsList = profiles.trait(
	"rows",
	"another client stored a list as the message of turn 1",
	({ sql }) => sql`insert into turns (id, message, indexed) values (1, '[1]', '[1]')`,
);
