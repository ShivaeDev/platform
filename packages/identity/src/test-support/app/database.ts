import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { admin, username } from "better-auth/plugins";
import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { accountPreferencesMigration } from "#server/accountPreferencesMigration.ts";
import { type DeclaredOptions, defineAuth } from "#server/better-auth/define.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { pastZonesMigration } from "#server/pastZonesMigration.ts";
import { Roles } from "#test/app/roles.ts";
import { quickPasswords } from "#test/quickPasswords.ts";

export const DEFAULT_ROLE = "member";
export const GUESTS = { name: "Robin", role: "guest" } as const;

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
	session: {
		...appOptions.session,
		fields: { createdAt: "openedAt", expiresAt: "endsAt", updatedAt: "usedAt", userId: "personId" },
		modelName: "authSession",
	},
	user: {
		additionalFields: { role: { fieldName: "accessRole", type: "string" } },
		fields: { createdAt: "registeredAt", email: "contactEmail", name: "displayName", updatedAt: "modifiedAt" },
		modelName: "authUser",
	},
} satisfies BetterAuthOptions;

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

const A_LOCK_TWO_WAITING_QUERIES_AND_THEIR_WATCHER = 4;

function appDatabase(options: AppOptions, maxConnections = A_LOCK_TWO_WAITING_QUERIES_AND_THEIR_WATCHER) {
	return makePostgresTestLayer({
		...clientOptions({ url: testDatabase.url }),
		fixtures: migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options }).pipe(
			Effect.andThen(
				migratePostgres({
					loader: Migrator.fromRecord({ "0001_account_preferences": accountPreferencesMigration, "0002_past_zones": pastZonesMigration }),
					lockTimeout: "5 seconds",
				}),
			),
			Effect.andThen(rateLimitWindows.apply),
		),
		maxConnections,
		migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	});
}

export const migratedApp = appDatabase(appOptions);
export const singleConnection = appDatabase(ownHashingOptions, 1);
export const guestDatabase = appDatabase(defineAuth({ defaultRole: DEFAULT_ROLE, guests: GUESTS, options: appOptions, roles: Roles }).options);
export const mappedDatabase = appDatabase(mappedOptions);
