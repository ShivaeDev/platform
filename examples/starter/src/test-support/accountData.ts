import { type Context, DateTime, Deferred, Effect, Layer } from "effect";
import { accountData as personalData } from "@shivaedev/identity/server/better-auth/accountData.ts";
import { assertBetterAuthSchema } from "@shivaedev/identity/server/better-auth/assertSchema.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

// The host's modules report their models to a collector of the host's own, which only a layer built beside them can read.
const hostModels = Effect.fn("AccountDataStory.hostModels")(function* () {
	const collected = yield* Deferred.make<Context.Service.Shape<typeof RepositoryModels>>();
	yield* startHost({ replacements: Layer.effectDiscard(Effect.flatMap(RepositoryModels, (models) => Deferred.succeed(collected, models))) });
	return yield* Deferred.await(collected);
});

export const accountData = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	create: () => ({}),
	layer: postgres,
	name: "account data",
	runIf: testDatabase,
	stages: [],
	verbs: (_engine, story) => ({
		columnsNoDeletionReaches: Effect.fn("AccountDataStory.columnsNoDeletionReaches")(function* () {
			story.tell("the host starts, and identity looks for columns that refer to a user and belong to no module's owned model");
			return yield* personalData(AppAuth).check.pipe(
				Effect.provideService(RepositoryModels, yield* hostModels()),
				Effect.as([]),
				Effect.catchTag("UncoveredUserColumns", ({ columns }) => Effect.succeed(columns)),
			);
		}),
		columnsNoMigrationCreates: () => {
			story.tell("identity compares the migrated database with the app's sign-in options");
			return assertBetterAuthSchema(AppAuth).pipe(
				Effect.as([]),
				Effect.catchTag("BetterAuthSchemaDrift", ({ missing }) => Effect.succeed(missing)),
			);
		},
	}),
});
