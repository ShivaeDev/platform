import { ConfigProvider, Effect, Redacted } from "effect";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { migrateApp } from "@shivaedev/server/migrateApp.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";

export function appTestDatabase<const TApp extends AppDescription>(app: TApp) {
	const runIf = postgresTestUrl("TEST_DATABASE_URL");
	return {
		around: withIsolatedDatabase,
		layer: makePostgresTestLayer({
			...clientOptions({ url: runIf.url }),
			initialize: (url) =>
				migrateApp(app).pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(url) } })))),
		}),
		runIf,
	};
}
