import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { admin } from "better-auth/plugins";
import { ConfigProvider, Duration, Effect, Exit, Layer, Scope } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator } from "effect/sql";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { accountPreferencesMigration } from "#server/accountPreferencesMigration.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { authenticatedUserWithProviderAccountsLayer } from "#server/session.ts";
import { aroundApi } from "#test/better-auth/aroundApi.ts";
import { Api, diagnostic, handlers } from "#test/native-sessions/api.ts";

export const NATIVE_ORIGIN = "capacitor://localhost";
export const ANDROID_ORIGIN = "https://localhost";
export const REVALIDATION_INTERVAL = Duration.millis(50);
export interface HostOptions {
	readonly accountPreferences?: boolean;
	readonly publicUrl?: string | undefined;
	readonly siblingOrigins?: readonly string[] | undefined;
	readonly trustedProxy?: string | undefined;
}

export const startHost = Effect.fn("NativeSessions.startHost")(function* (
	nativeOrigins: readonly string[] | undefined,
	{ accountPreferences = false, publicUrl, siblingOrigins, trustedProxy }: HostOptions = {},
) {
	const pool = yield* betterAuthDatabase();
	const options = {
		// Better Auth skips its origin check under test unless asked; the host keeps it on so stories see the answers a deployment gives.
		advanced: { disableOriginCheck: false },
		"baseURL": "http://127.0.0.1",
		database: pool,
		emailAndPassword: { autoSignIn: false, enabled: true },
		logger: { disabled: true },
		plugins: [admin()],
		socialProviders: { apple: { clientId: "story-client", clientSecret: "story-secret" } },
	} satisfies BetterAuthOptions;
	yield* Effect.promise(async () => (await getMigrations(options)).runMigrations());
	if (accountPreferences) {
		yield* migratePostgres({ loader: Migrator.fromRecord({ "0001_account_preferences": accountPreferencesMigration }), lockTimeout: "5 seconds" });
	}
	const origin = siblingOrigins === undefined ? {} : { origin: { allow: siblingOrigins, missing: "allow" as const, sameOrigin: true as const } };
	const mounted = yield* betterAuthMount(defineAuth({ nativeOrigins, options }), { accountPreferences, ...origin }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(
			ConfigProvider.layer(
				ConfigProvider.fromEnv({
					env: {
						// A story signs in more callers from one address than the default limit lets through.
						"AUTH_RATE_LIMIT_ENABLED": "false",
						"BETTER_AUTH_SECRET": "native-session-story-secret-with-at-least-32-characters",
						...(publicUrl === undefined ? {} : { "PUBLIC_URL": publicUrl }),
					},
				}),
			),
		),
	);
	const preferences = yield* AccountPreferencesStore.pipe(Effect.provide(accountPreferencesStore));
	const activity = { available: true, lookups: 0 };
	aroundApi(mounted.auth, "getSession", (_headers, lookup) => {
		activity.lookups += 1;
		return activity.available ? lookup() : Promise.reject(new Error("Session provider unavailable"));
	});
	const sessions = {
		...mounted.sessions,
		streamRevalidationInterval: REVALIDATION_INTERVAL,
	};
	const recorder = yield* logRecorder;
	const changes = yield* LiveServer.pipe(Effect.provide(liveServerLayer.pipe(Layer.provide(Reactivity.layer))));
	const receiver = yield* otlpReceiver({});
	const hostScope = yield* Scope.make();
	const stop = Scope.close(hostScope, Exit.void);
	yield* Effect.addFinalizer(() => stop);
	const context = yield* Layer.build(
		appHost({
			browserErrors: { includeUserId: true, log: true, requireSession: true },
			config: { port: 0 },
			group: Api,
			handlers: handlers.pipe(Layer.provideMerge(authenticatedUserWithProviderAccountsLayer())),
			routes: Layer.mergeAll(
				mounted.routes,
				HttpRouter.add("GET", "/diagnostic", diagnostic.pipe(Effect.map(HttpServerResponse.text))),
				HttpRouter.add("POST", "/resync", changes.resync().pipe(Effect.map(HttpServerResponse.jsonUnsafe))),
			),
			services: Layer.succeed(LiveServer, changes),
			sessions: Layer.succeed(SessionPolicy, sessions),
		}).pipe(
			Layer.provide(recorder.layer),
			Layer.provide(
				ConfigProvider.layer(
					ConfigProvider.fromEnv({
						env: {
							"OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url,
							"OTEL_EXPORTER_OTLP_PROTOCOL": "http/json",
							...(trustedProxy === undefined ? {} : { "TRUSTED_PROXY": trustedProxy }),
						},
					}),
				),
			),
		),
	).pipe(Scope.provide(hostScope));
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("The native session host needs a TCP listener");
	}
	return { activity, auth: mounted.auth, baseUrl: `http://127.0.0.1:${server.address.port}`, logs: recorder.logs, pool, preferences, receiver, stop };
});
export type Host = Effect.Success<ReturnType<typeof startHost>>;
