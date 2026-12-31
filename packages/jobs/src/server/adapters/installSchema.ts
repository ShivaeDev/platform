import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect, Redacted } from "effect";
import { PgBoss } from "pg-boss";
import { deadLetterResolutionPlan } from "#server/deadLetterResolutionPlan.ts";
import { deferralStorePlan } from "#server/deferralStorePlan.ts";
import type { PgBossSchemaOptions } from "#server/schema.ts";

// pg-boss upgrades the tables while it starts and then builds the new indexes in the background, reporting each step as an event. It pauses between two rounds of builds, here for the shortest time it accepts, so an installation after a failed build soon repeats it.
function upgraded(client: PgBoss) {
	return Effect.callback<void, unknown>((resume) => {
		function fail(error: unknown) {
			resume(Effect.fail(error));
		}
		async function check() {
			const builds = await client.getBamStatus();
			if (!builds.some(({ status }) => status === "pending" || status === "in_progress" || status === "failed")) {
				resume(Effect.void);
			}
		}
		client.on("error", fail);
		client.on("bam", () => void check().catch(fail));
		client.start().then(check).catch(fail);
	});
}

export const installSchema = Effect.fnUntraced(function* ({ schema = "pgboss" }: PgBossSchemaOptions) {
	const { config } = yield* PgClient.PgClient;
	// pg-boss sends several statements at once, which Effect SQL's connection refuses, so the installation opens its own.
	const connectionString = Redacted.value(yield* Effect.fromNullishOr(config.url));
	const client = yield* Effect.acquireRelease(
		Effect.sync(() => new PgBoss({ bamIntervalSeconds: 10, connectionString, registerInstance: false, schedule: false, schema, supervise: false })),
		(started) => Effect.promise(() => started.stop({ graceful: false })),
	);
	yield* upgraded(client);
	yield* Effect.tryPromise({
		catch: (error) => error,
		try: async () => {
			for (const plan of [deferralStorePlan(schema), deadLetterResolutionPlan(schema)]) {
				await client.getDb().executeSql(plan);
			}
		},
	});
});
