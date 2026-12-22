import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { admin, username } from "better-auth/plugins";
import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { postgresMigration } from "@shivaedev/rate-limit/postgresMigration.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { accountPreferencesMigration } from "#server/accountPreferencesMigration.ts";
import type { DeclaredOptions } from "#server/better-auth/define.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { quickPasswords } from "#test/quickPasswords.ts";

export const DEFAULT_ROLE = "member";

const credentials = { clientId: "story-client", clientSecret: "story-secret" };

export const appOptions = {
	// Better Auth skips its origin check under test unless asked; the app keeps it on so stories see the answers a deployment gives.
	advanced: { disableOriginCheck: false },
	emailAndPassword: { enabled: true, password: quickPasswords },
	logger: { disabled: true },
	plugins: [admin({ defaultRole: DEFAULT_ROLE })],
	// A story signs in more callers from one address than the default limit lets through.
	rateLimit: { customRules: { "/**": false } },
	session: { expiresIn: 3600 },
	socialProviders: { apple: credentials, github: credentials },
} satisfies BetterAuthOptions;

export const ownHashingOptions = { ...appOptions, emailAndPassword: { enabled: true } } satisfies BetterAuthOptions;

export type AppOptions = DeclaredOptions & { readonly plugins: BetterAuthPlugin[] };

export const mappedOptions = {
	...appOptions,
	account: { fields: { accountId: "externalId", providerId: "providerName", userId: "ownerId" }, modelName: "authAccount" },
	advanced: { ...appOptions.advanced, database: { generateId: "uuid" } },
	plugins: [username()],
	session: { ...appOptions.session, fields: { expiresAt: "endsAt" }, modelName: "authSession" },
	user: {
		additionalFields: { role: { fieldName: "accessRole", type: "string" } },
		fields: { createdAt: "registeredAt", email: "contactEmail", name: "displayName", updatedAt: "modifiedAt" },
		modelName: "authUser",
	},
} satisfies BetterAuthOptions;

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

// Applications build their client with clientOptions, so stored names are snake case beneath camel-case fields.
// A story about waiting queries holds a lock and two queries open while it watches them.
function appDatabase(options: AppOptions, maxConnections = 4) {
	return makePostgresTestLayer({
		...clientOptions({ url: testDatabase.url }),
		fixtures: migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options }).pipe(
			Effect.andThen(
				migratePostgres({
					loader: Migrator.fromRecord({ "0001_account_preferences": accountPreferencesMigration, "0002_rate_limit": postgresMigration }),
					lockTimeout: "5 seconds",
				}),
			),
		),
		maxConnections,
		migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	});
}

export const migratedApp = appDatabase(appOptions);
export const singleConnection = appDatabase(ownHashingOptions, 1);
export const mappedDatabase = appDatabase(mappedOptions);
