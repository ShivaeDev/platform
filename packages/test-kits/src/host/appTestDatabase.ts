import { Effect } from "effect";
import { assertBetterAuthSchema } from "@shivaedev/identity/server/better-auth/assertSchema.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { storyStart } from "#host/adapters/storyStart.ts";
import { requireIndexes } from "#host/requireIndexes.ts";
import { storyMigration } from "#host/storyMigration.ts";

export function appTestDatabase<const TApp extends AppDescription>(app: TApp) {
	const runIf = postgresTestUrl("TEST_DATABASE_URL");
	return {
		// Better Auth reads JavaScript's Date, so Date follows the story's clock too.
		around: <A, E, R>(effect: Effect.Effect<A, E, R>) => withIsolatedDatabase(withControlledDate(effect)),
		clock: storyStart,
		layer: makePostgresTestLayer({
			...clientOptions({ url: runIf.url }),
			initialize: (url) => Effect.andThen(storyMigration(app, url), Effect.andThen(assertBetterAuthSchema(app.auth), requireIndexes())),
		}),
		runIf,
	};
}
