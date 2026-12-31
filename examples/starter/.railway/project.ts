import { Effect } from "effect";
import { project, type RailwayContext, volume } from "railway/iac";
import { databaseService } from "@shivaedev/deploy/railway/databaseService.ts";
import { webService } from "@shivaedev/deploy/railway/webService.ts";
import { workerService } from "@shivaedev/deploy/railway/workerService.ts";

export const railwayProject = Effect.fnUntraced(function* (ctx: RailwayContext) {
	const { database, resources } = yield* databaseService("Postgres", {
		limits: { cpu: 2, memoryBytes: 1_073_741_824 },
		volume: volume("postgres-volume"),
	});
	const web = webService("web", {
		env: {
			"BETTER_AUTH_SECRET": ctx.shared.BETTER_AUTH_SECRET,
			"DATABASE_URL": database.env.DATABASE_URL,
			"PUBLIC_URL": ctx.shared.PUBLIC_URL,
		},
	});
	const worker = workerService("worker", {
		env: {
			"DATABASE_URL": database.env.DATABASE_URL,
			"EMAIL_FROM": ctx.shared.EMAIL_FROM,
			"PUBLIC_URL": ctx.shared.PUBLIC_URL,
			"RESEND_API_KEY": ctx.shared.RESEND_API_KEY,
		},
	});
	return project(ctx.projectName ?? "app", { resources: [...resources, web, worker] });
});
