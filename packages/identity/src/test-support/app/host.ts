import { ConfigProvider, Effect, Exit, Layer, Option, Scope } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { AUTH_TEST_SECRET } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import {
	authenticatedLayer,
	authenticatedUserLayer,
	authenticatedUserWithProviderAccountsLayer,
	maybeAuthenticatedLayer,
	type SessionShape,
} from "#server/session.ts";
import { Api, diagnostic, handlers, Roles } from "#test/app/api.ts";
import { appOptions, DEFAULT_ROLE } from "#test/app/database.ts";
import { aroundApi } from "#test/better-auth/aroundApi.ts";

export interface AppSettings {
	accountPreferences: boolean;
	missingOrigin: "allow" | "reject";
	nativeOrigins: readonly string[] | undefined;
	publicUrl: string | undefined;
	siblingOrigins: readonly string[] | undefined;
	trustedProxy: string | undefined;
	user: (user: SessionShape["user"]) => SessionShape["user"];
}

function environment(values: Readonly<Record<string, string | undefined>>) {
	const env = Object.fromEntries(Object.entries(values).filter((entry): entry is [string, string] => entry[1] !== undefined));
	return Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env })));
}

export const startHost = Effect.fn("App.startHost")(function* (settings: AppSettings) {
	const { accountPreferences, missingOrigin, nativeOrigins, publicUrl, siblingOrigins, trustedProxy } = settings;
	const auth = defineAuth({
		defaultRole: DEFAULT_ROLE,
		nativeOrigins,
		options: { ...appOptions, database: yield* betterAuthDatabase() },
		roles: Roles,
	});
	const origin =
		siblingOrigins === undefined && missingOrigin === "allow"
			? {}
			: { origin: { allow: siblingOrigins ?? [], missing: missingOrigin, sameOrigin: true as const } };
	const mounted = yield* betterAuthMount(auth, { accountPreferences, ...origin }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(
			ConfigProvider.layer(
				ConfigProvider.fromEnv({
					env: {
						// A story signs in more callers from one address than the default limit lets through.
						"AUTH_RATE_LIMIT_ENABLED": "false",
						"BETTER_AUTH_SECRET": AUTH_TEST_SECRET,
						...(publicUrl === undefined ? {} : { "PUBLIC_URL": publicUrl }),
					},
				}),
			),
		),
	);
	const lookups = { accounts: 0, failingAccounts: 0, sessions: 0, storage: "available" };
	aroundApi(mounted.auth, "getSession", (_headers, lookup) => {
		lookups.sessions += 1;
		return lookups.storage === "available"
			? lookup()
			: Promise.reject(Object.assign(new Error("database closed"), { cookie: "session=cookie-plaintext" }));
	});
	aroundApi(mounted.auth, "listUserAccounts", (_headers, lookup) => {
		lookups.accounts += 1;
		return lookups.accounts > lookups.failingAccounts ? lookup() : Promise.reject(new Error("accounts unavailable"));
	});
	const sessions: SessionPolicy["Service"] = {
		...mounted.sessions,
		provider: {
			get: (headers) =>
				Effect.map(
					mounted.sessions.provider.get(headers),
					Option.map(({ user }) => ({ user: settings.user(user) })),
				),
		},
	};
	const recorder = yield* logRecorder;
	const live = yield* LiveServer.pipe(Effect.provide(liveServerLayer.pipe(Layer.provide(Reactivity.layer))));
	const receiver = yield* otlpReceiver({});
	const hostScope = yield* Scope.make();
	const stop = Scope.close(hostScope, Exit.void);
	yield* Effect.addFinalizer(() => stop);
	const context = yield* Layer.build(
		appHost({
			browserErrors: { includeUserId: true, log: true, requireSession: true },
			config: { port: 0 },
			group: Api,
			handlers: Layer.mergeAll(
				handlers.ids.pipe(Layer.provideMerge(authenticatedLayer())),
				handlers.linked.pipe(Layer.provideMerge(authenticatedUserWithProviderAccountsLayer())),
				handlers.members.pipe(Layer.provideMerge(authenticatedUserLayer())),
				handlers.public.pipe(Layer.provideMerge(maybeAuthenticatedLayer())),
			),
			routes: Layer.merge(mounted.routes, HttpRouter.add("GET", "/diagnostic", diagnostic.pipe(Effect.map(HttpServerResponse.text)))),
			services: Layer.succeed(LiveServer, live),
			sessions: Layer.succeed(SessionPolicy, sessions),
		}).pipe(
			Layer.provide(recorder.layer),
			environment({ "OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url, "OTEL_EXPORTER_OTLP_PROTOCOL": "http/json", "TRUSTED_PROXY": trustedProxy }),
		),
	).pipe(Scope.provide(hostScope));
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("The app needs a TCP listener");
	}
	return {
		announce: live.resync(),
		auth: mounted.auth,
		baseUrl: `http://127.0.0.1:${server.address.port}`,
		logs: recorder.logs,
		lookups,
		preferences: yield* AccountPreferencesStore.pipe(Effect.provide(accountPreferencesStore)),
		receiver,
		stop,
	};
});
export type Host = Effect.Success<ReturnType<typeof startHost>>;
