import { Effect } from "effect";
import { jobsStory } from "#test/jobsStory.ts";
import { schemaVerbs } from "#test/schemaVerbs.ts";

const { dropsSchema, installs, installsPlainPgBoss } = schemaVerbs;

export function installed(schema: string) {
	return jobsStory.trait("given", `the jobs schema is installed into ${schema}`, () => Effect.andThen(dropsSchema(schema), installs(schema)));
}

export function installedByPgBoss(schema: string) {
	return jobsStory.trait("given", `pg-boss alone installed ${schema}`, () => Effect.andThen(dropsSchema(schema), installsPlainPgBoss(schema)));
}
