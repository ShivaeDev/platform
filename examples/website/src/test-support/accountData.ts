import { type Context, Deferred, Effect, Layer } from "effect";
import { accountData as identityAccountData } from "@shivaedev/identity/server/better-auth/accountData.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";
import { postgres } from "#test-support/postgres.ts";

// The repositories report their models while the server starts, and only a layer inside that server can read the reports. This kit's layer hands them
// to Platform's check for columns that refer to a user and that neither the export nor the deletion of an account covers.
export const accountData = storyKit({
	...postgres,
	*create() {
		const repositoryModels = yield* Deferred.make<Context.Service.Shape<typeof RepositoryModels>>();
		yield* startedHost(app, web, {
			replacements: Layer.effectDiscard(Effect.flatMap(RepositoryModels, (models) => Deferred.succeed(repositoryModels, models))),
		});
		return yield* Deferred.await(repositoryModels);
	},
	name: "account data",
	stages: [],
	verbs: (repositoryModels) => ({
		userColumnsMissingFromExportOrDeletion: () =>
			identityAccountData(AppAuth).check.pipe(
				Effect.provideService(RepositoryModels, repositoryModels),
				Effect.as([]),
				Effect.catchTag("UncoveredUserColumns", ({ columns }) => Effect.succeed(columns)),
			),
	}),
});
