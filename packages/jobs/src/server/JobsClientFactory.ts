import { Context } from "effect";
import { PgBoss } from "pg-boss";
import type { PgBossClientFactory } from "#server/adapters/client.ts";

export const JobsClientFactory = Context.Reference<PgBossClientFactory>("@shivaedev/jobs/JobsClientFactory", {
	defaultValue: () => (options) => new PgBoss(options),
});
