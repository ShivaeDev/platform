import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { admin, testUtils } from "better-auth/plugins";
import { ConfigProvider, Duration, Effect, Exit, Layer, Scope } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { Migrator, SqlClient } from "effect/sql";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { AUTH_TEST_SECRET } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { permissionLayer } from "#server/permissionLayer.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { authenticatedUserLayer } from "#server/session.ts";
import { trustedOrigins } from "#server/trustedOrigins.ts";
import { AdminApi, adminHandlers, adminRoutes } from "#test/auth/adminApi.ts";
import { countQueries } from "#test/auth/countQueries.ts";
import { ManagementPermission, TestRoles, ToolsPermission } from "#test/auth/permissions.ts";

export const REVALIDATION_INTERVAL = Duration.millis(100);

export const startAdminHost = Effect.gen(function* () {
	const poolScope = yield* Scope.make();
	yield* Effect.addFinalizer(() => Scope.close(poolScope, Exit.void));
	const observed = countQueries(yield* SqlClient.SqlClient);
	const pool = yield* betterAuthDatabase().pipe(
		Effect.provideService(Scope.Scope, poolScope),
		Effect.provideService(SqlClient.SqlClient, observed.sql),
	);
	const queries = observed.queries;
	const options = {
		"baseURL": "http://localhost:3000",
		database: pool,
		plugins: [admin(), testUtils()],
		session: { cookieCache: { enabled: false } },
		user: { fields: { image: "avatar", name: "display_name" }, modelName: "members" },
	} satisfies BetterAuthOptions;
	yield* migratePostgres({
		loader: Migrator.fromRecord({
			"001_auth": Effect.tryPromise(async () => (await getMigrations(options)).runMigrations()),
		}),
		lockTimeout: "5 seconds",
		table: "auth_migrations",
	});
	const declaration = defineAuth({ defaultRole: "user", options, roles: TestRoles });
	const {
		auth,
		profiles,
		sessions: authSessions,
		routes,
	} = yield* betterAuthMount(declaration, { origin: trustedOrigins({ allow: ["http://localhost:3000"], missing: "allow" }) }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))),
	);
	const state: { handlerRequests: string[]; providerUnavailable: boolean } = { handlerRequests: [], providerUnavailable: false };
	const provider = authSessions.provider;
	const sessions = {
		...authSessions,
		provider: {
			get: (headers: Parameters<typeof provider.get>[0]) =>
				Effect.suspend(() =>
					state.providerUnavailable ? Effect.fail(new AuthUnavailable({ message: "Session provider unavailable" })) : provider.get(headers),
				),
		},
		streamRevalidationInterval: REVALIDATION_INTERVAL,
	};
	const context = yield* Layer.build(
		appHost({
			config: { port: 0 },
			group: AdminApi,
			handlers: adminHandlers(state).pipe(
				Layer.provideMerge(Layer.mergeAll(permissionLayer(ToolsPermission), permissionLayer(ManagementPermission), authenticatedUserLayer())),
			),
			routes: Layer.merge(routes, adminRoutes(state)),
			sessions: Layer.succeed(SessionPolicy, sessions),
		}),
	);
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP server");
	}
	return {
		auth,
		baseUrl: `http://127.0.0.1:${server.address.port}`,
		declaration,
		headers: new Headers(),
		profiles,
		queries,
		state,
		stopStorage: Scope.close(poolScope, Exit.void),
		userId: "",
	};
});

export type AdminHost = Effect.Success<typeof startAdminHost>;
