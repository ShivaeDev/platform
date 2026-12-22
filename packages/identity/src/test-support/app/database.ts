import type { BetterAuthOptions } from "better-auth";
import { admin } from "better-auth/plugins";
import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { postgresMigration } from "@shivaedev/rate-limit/postgresMigration.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { accountPreferencesMigration } from "#server/accountPreferencesMigration.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";

export const DEFAULT_ROLE = "member";

const credentials = { clientId: "story-client", clientSecret: "story-secret" };

export const appOptions = {
	// Better Auth skips its origin check under test unless asked; the app keeps it on so stories see the answers a deployment gives.
	advanced: { disableOriginCheck: false },
	emailAndPassword: { enabled: true },
	logger: { disabled: true },
	plugins: [admin({ defaultRole: DEFAULT_ROLE })],
	session: { expiresIn: 3600 },
	socialProviders: { apple: credentials, github: credentials },
} satisfies BetterAuthOptions;

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

export const migratedApp = makePostgresTestLayer({
	fixtures: migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options: appOptions }).pipe(
		Effect.andThen(
			migratePostgres({
				loader: Migrator.fromRecord({ "0001_account_preferences": accountPreferencesMigration, "0002_rate_limit": postgresMigration }),
				lockTimeout: "5 seconds",
			}),
		),
	),
	// A story about waiting queries holds a lock and two queries open while it watches them.
	maxConnections: 4,
	migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
