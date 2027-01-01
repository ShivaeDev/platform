import { type Context, Deferred, Effect, Layer } from "effect";
import { accountData as identityAccountData } from "@shivaedev/identity/server/better-auth/accountData.ts";
import { assertBetterAuthSchema } from "@shivaedev/identity/server/better-auth/assertSchema.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";
import { postgres } from "#test-support/postgres.ts";

// Each repository reports its model while the server starts, and only a layer inside that server can read the reports. This one hands them to the
// test.
const collectModelsFromServer = Effect.fn("AccountDataStory.collectModelsFromServer")(function* () {
	const repositoryModels = yield* Deferred.make<Context.Service.Shape<typeof RepositoryModels>>();
	yield* startedHost(app, web, {
		replacements: Layer.effectDiscard(Effect.flatMap(RepositoryModels, (models) => Deferred.succeed(repositoryModels, models))),
	});
	return yield* Deferred.await(repositoryModels);
});

// Finds the gaps between the tables in the database and what accounts need. Both checks return the columns at fault, so an empty list is good.
export const accountData = storyKit({
	...postgres,
	create: () => ({}),
	name: "account data",
	stages: [],
	verbs: (_engine, story) => ({
		signInColumnsMissingFromMigrations: () => {
			story.tell("Platform compares the migrated database with the app's sign-in options");
			return assertBetterAuthSchema(AppAuth).pipe(
				Effect.as([]),
				Effect.catchTag("BetterAuthSchemaDrift", ({ missing }) => Effect.succeed(missing)),
			);
		},
		userColumnsMissingFromExportOrDeletion: Effect.fn("AccountDataStory.userColumnsMissingFromExportOrDeletion")(function* () {
			story.tell(
				"the server starts, and Platform looks for columns that refer to a user and that neither the export nor the deletion of an account covers",
			);
			return yield* identityAccountData(AppAuth).check.pipe(
				Effect.provideService(RepositoryModels, yield* collectModelsFromServer()),
				Effect.as([]),
				Effect.catchTag("UncoveredUserColumns", ({ columns }) => Effect.succeed(columns)),
			);
		}),
	}),
});
