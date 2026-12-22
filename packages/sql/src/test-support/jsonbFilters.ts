import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { jsonb } from "#jsonb.ts";
import { makeRepository } from "#repository.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";
import { onPostgres } from "#test/engines.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

class Profile extends Model.Class<Profile>("JsonbFilterProfile")({
	details: jsonb(
		Schema.NullOr(
			Schema.Struct({
				gt: Schema.optionalKey(Schema.NumberFromString),
				in: Schema.optionalKey(Schema.Array(Schema.NumberFromString)),
				not: Schema.optionalKey(Schema.Null),
			}),
		),
	),
	id: Schema.Int,
	name: Schema.String,
}) {}

const jsonbFilterEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const tableName = uniqueTable("jsonb_filters");
	yield* ownTable(sql, tableName, sql`id integer primary key, name text not null, details jsonb`);
	const profiles = yield* makeRepository(Profile, { idColumn: "id", spanPrefix: "Profile", tableName });
	return { profiles, sql, tableName };
});

type JsonbFilterEngine = Effect.Success<ReturnType<typeof jsonbFilterEngine>>;

export const jsonbFilters = storyKit({
	...onPostgres,
	create: jsonbFilterEngine,
	name: "PostgreSQL JSONB filters",
	stages: ["rows"],
	verbs: ({ profiles }: JsonbFilterEngine, story) => ({
		profilesWith: (where: FindManyFilter<typeof Profile>) =>
			Effect.suspend(() => {
				story.tell("the repository reads profiles matching the details filter");
				return Effect.map(profiles.findMany({ orderBy: { direction: "asc", field: "id" }, select: ["name"], where }), (rows) =>
					rows.map(({ name }) => name),
				);
			}),
	}),
});

export function distinctDetails() {
	return jsonbFilters.trait(
		"rows",
		"seven profiles are named after their stored details, with numbers encoded as strings; those of never set are SQL NULL",
		({ sql, tableName }) =>
			Effect.asVoid(sql`insert into ${sql(tableName)} (id, name, details) values
				(1, 'never set', null), (2, 'JSON null', 'null'::jsonb), (3, 'gt 7', '{"gt":"7"}'::jsonb), (4, 'gt 8', '{"gt":"8"}'::jsonb),
				(5, 'in 7', '{"in":["7"]}'::jsonb), (6, 'gt 7 in 7', '{"gt":"7","in":["7"]}'::jsonb), (7, 'not null', '{"not":null}'::jsonb)`),
	);
}
