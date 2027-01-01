import { Effect } from "effect";
import { github, project, type RailwayContext, volume } from "railway/iac";
import { databaseService } from "@shivaedev/deploy/railway/databaseService.ts";
import { webService } from "@shivaedev/deploy/railway/webService.ts";

const WEBSITE = "pnpm --filter @shivaedev/website";

// One small process serves the page and runs its jobs. The limits are what a bad day may cost.
export const railwayProject = Effect.fnUntraced(function* (ctx: RailwayContext) {
	const { database, resources } = yield* databaseService("Postgres", {
		limits: { cpu: 1, memoryBytes: 268_435_456 },
		// The disk that Railway made with the database. Without its region and size, a plan wants to clear both.
		volume: volume("postgres-volume", { region: "europe-west4-drams3a", "sizeMB": 50_000 }),
	});
	const web = webService("web", {
		build: { buildCommand: `${WEBSITE} build`, builder: "RAILPACK", watchPatterns: ["examples/website/**"] },
		deploy: {
			limitOverride: { containers: { cpu: 1, memoryBytes: 402_653_184 } },
			preDeployCommand: [`${WEBSITE} migrate`],
			startCommand: "cd examples/website && exec node --conditions=@shivaedev/source src/server/main.ts start",
		},
		env: {
			"BETTER_AUTH_SECRET": ctx.shared.BETTER_AUTH_SECRET,
			"DATABASE_URL": database.env.DATABASE_URL,
			"PUBLIC_URL": ctx.shared.PUBLIC_URL,
		},
		source: github("ShivaeDev/platform", { branch: "main" }),
	});
	return project(ctx.projectName ?? "website", { resources: [...resources, web] });
});
