import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { admin, username } from "better-auth/plugins";
import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { postgresMigration } from "@shivaedev/rate-limit/postgresMigration.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { accountPreferencesMigration } from "#server/accountPreferencesMigration.ts";
import type { DeclaredOptions } from "#server/better-auth/define.ts";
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

export type AppOptions = DeclaredOptions & { readonly plugins: BetterAuthPlugin[] };

// An application that brings its own table names, column names, ids and usernames.
export const mappedOptions = {
	...appOptions,
	account: { fields: { accountId: "externalId", providerId: "providerName", userId: "ownerId" }, modelName: "authAccount" },
	advanced: { ...appOptions.advanced, database: { generateId: "uuid" } },
	plugins: [username()],
	user: {
		additionalFields: { role: { fieldName: "accessRole", type: "string" } },
		fields: { createdAt: "registeredAt", email: "contactEmail", name: "displayName", updatedAt: "modifiedAt" },
		modelName: "authUser",
	},
} satisfies BetterAuthOptions;

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

function appDatabase(options: AppOptions) {
	return makePostgresTestLayer({
		fixtures: migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options }).pipe(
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
}

export const migratedApp = appDatabase(appOptions);
export const mappedDatabase = appDatabase(mappedOptions);
