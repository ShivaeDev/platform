import { Effect } from "effect";
import { github, project, type RailwayContext, volume } from "railway/iac";
import { databaseService } from "@shivaedev/deploy/railway/databaseService.ts";
import { webService } from "@shivaedev/deploy/railway/webService.ts";

const RUN_WEBSITE_SCRIPT = "pnpm --filter @shivaedev/website";
const BYTES_PER_MB = 1_048_576;

// The website on its host, Railway: one web process, which also runs the background jobs, and one PostgreSQL. The limits cap what Railway can charge.
export const railwayProject = Effect.fnUntraced(function* (context: RailwayContext) {
	const { database, resources } = yield* databaseService("Postgres", {
		limits: { cpu: 1, memoryBytes: 256 * BYTES_PER_MB },
		// Railway created this disk itself. If its region or size were missing here, the next deployment plan would reset them.
		volume: volume("postgres-volume", { region: "europe-west4-drams3a", "sizeMB": 50_000 }),
	});
	const web = webService("web", {
		build: { buildCommand: `${RUN_WEBSITE_SCRIPT} build`, builder: "RAILPACK", watchPatterns: ["examples/website/**"] },
		deploy: {
			limitOverride: { containers: { cpu: 1, memoryBytes: 384 * BYTES_PER_MB } },
			preDeployCommand: [`${RUN_WEBSITE_SCRIPT} migrate`],
			startCommand: "cd examples/website && exec node --conditions=@shivaedev/source src/server/main.ts start",
		},
		env: {
			"BETTER_AUTH_SECRET": context.shared.BETTER_AUTH_SECRET,
			"DATABASE_URL": database.env.DATABASE_URL,
			"PUBLIC_URL": context.shared.PUBLIC_URL,
		},
		source: github("ShivaeDev/platform", { branch: "main" }),
	});
	return project(context.projectName ?? "website", { resources: [...resources, web] });
});
