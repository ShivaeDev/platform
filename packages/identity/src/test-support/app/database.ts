import type { BetterAuthOptions } from "better-auth";
import { admin } from "better-auth/plugins";
import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { accountPreferencesMigration } from "#server/accountPreferencesMigration.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";

export const DEFAULT_ROLE = "member";

export const appOptions = {
	// Better Auth skips its origin check under test unless asked; the app keeps it on so stories see the answers a deployment gives.
	advanced: { disableOriginCheck: false },
	"baseURL": "http://127.0.0.1",
	emailAndPassword: { autoSignIn: false, enabled: true },
	logger: { disabled: true },
	plugins: [admin({ defaultRole: DEFAULT_ROLE })],
	session: { expiresIn: 3600 },
	socialProviders: { apple: { clientId: "story-client", clientSecret: "story-secret" } },
} satisfies BetterAuthOptions;

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

// Every story clones this migrated template, so only a story about migrations pays for running them.
export const migratedApp = makePostgresTestLayer({
	fixtures: migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options: appOptions }).pipe(
		Effect.andThen(
			migratePostgres({ loader: Migrator.fromRecord({ "0001_account_preferences": accountPreferencesMigration }), lockTimeout: "5 seconds" }),
		),
	),
	// A story about waiting queries holds a lock and two queries open while it watches them.
	maxConnections: 4,
	migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
