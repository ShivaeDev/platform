import { Effect } from "effect";
import { project, type RailwayContext, volume } from "railway/iac";
import { databaseService } from "@shivaedev/deploy/railway/databaseService.ts";
import { webService } from "@shivaedev/deploy/railway/webService.ts";

// One small process serves the page and runs its jobs. The limits are what a bad day may cost.
export const railwayProject = Effect.fnUntraced(function* (ctx: RailwayContext) {
	const { database, resources } = yield* databaseService("Postgres", {
		limits: { cpu: 1, memoryBytes: 268_435_456 },
		volume: volume("postgres-data"),
	});
	const web = webService("web", {
		deploy: { limitOverride: { containers: { cpu: 1, memoryBytes: 402_653_184 } } },
		env: {
			"BETTER_AUTH_SECRET": ctx.shared.BETTER_AUTH_SECRET,
			"DATABASE_URL": database.env.DATABASE_URL,
			"PUBLIC_URL": ctx.shared.PUBLIC_URL,
		},
	});
	return project(ctx.projectName ?? "website", { resources: [...resources, web] });
});
