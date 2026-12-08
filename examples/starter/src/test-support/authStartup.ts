import { ConfigProvider, DateTime, Effect, Redacted } from "effect";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { secret } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

export const authStartup = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	create: () => ({ validation: "not started" }),
	layer: postgres,
	name: "authentication startup",
	runIf: testDatabase,
	stages: [],
	verbs: (engine) => ({
		closeAuthenticationScope: Effect.fn("AuthStartupStory.closeAuthenticationScope")(function* () {
			yield* Effect.scoped(
				Effect.gen(function* () {
					const { auth } = yield* betterAuthMount({
						...AppAuth,
						options: { ...AppAuth.options, "baseURL": "http://localhost:3000" },
					}).pipe(
						Effect.provide(memoryStore),
						Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": Redacted.value(secret) } }))),
					);
					const context = yield* Effect.promise(() => auth.$context);
					if (context.checkSchema === undefined) {
						return yield* Effect.die("The PostgreSQL auth adapter must provide schema validation");
					}
					const validation = context.checkSchema();
					engine.validation = validation === undefined ? "completed" : "pending";
					if (validation !== undefined) {
						yield* Effect.tryPromise(() => validation);
					}
				}),
			);
		}),
		schemaValidation: () => Effect.sync(() => engine.validation),
	}),
});
