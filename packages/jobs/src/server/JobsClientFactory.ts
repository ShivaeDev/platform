import { Context } from "effect";
import { type ConstructorOptions, PgBoss } from "pg-boss";

export const JobsClientFactory = Context.Reference<(options: ConstructorOptions) => PgBoss>("@shivaedev/jobs/JobsClientFactory", {
	defaultValue: () => (options) => new PgBoss(options),
});
