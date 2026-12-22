import { betterAuth } from "better-auth";
import { ConfigProvider, Effect, Exit, Layer, Option, Scope } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { storedRoleOptions } from "#server/better-auth/storedRoleOptions.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { betterAuthUserDirectory } from "#server/better-auth/userDirectory.ts";
import { userProfiles } from "#server/better-auth/userProfiles.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { UserDirectory } from "#server/UserDirectory.ts";
import { diagnostic, handlers, ServedApi } from "#test/app/api.ts";
import { DEFAULT_ROLE } from "#test/app/database.ts";
import { doorRoutes } from "#test/app/doors.ts";
import { Membership, outsideRequests, requestMembers } from "#test/app/membership.ts";
import { Roles } from "#test/app/roles.ts";
import type { AppSettings } from "#test/app/settings.ts";
import { aroundApi } from "#test/better-auth/aroundApi.ts";

// A provider that is down fails with an error that carries what it knew.
function providerError() {
	return Object.assign(new Error("The provider is down: token=provider-token", { cause: new Error("password=database-password") }), {
		cookie: "session=provider-cookie",
	});
}

function outage(lookups: { readonly provider: string }) {
	return {
		id: "story-outage",
		onRequest: () => {
			if (lookups.provider === "down") {
				throw providerError();
			}
			return Promise.resolve();
		},
	};
}

export const startHost = Effect.fn("App.startHost")(function* (settings: AppSettings) {
	const { base, defaultRole, env, maxBodySize, missingOrigin, mount, nativeOrigins, options, siblingOrigins } = settings;
	const environment = ConfigProvider.layer(ConfigProvider.fromEnvRecord(env));
	const profileReads: (readonly string[])[] = [];
	const lookups = {
		accounts: 0,
		failingAccounts: 0,
		profiles: profileReads,
		provider: "available",
		sessionEndsBeforeAccounts: false,
		sessions: 0,
		storage: "available",
	};
	const recorder = yield* logRecorder;
	const receiver = yield* otlpReceiver({});
	Object.assign(env, { "OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url, "OTEL_EXPORTER_OTLP_PROTOCOL": "http/json" });
	const emailAndPassword = { ...base.emailAndPassword, enabled: true, ...options.emailAndPassword };
	const auth = defineAuth({
		defaultRole: DEFAULT_ROLE,
		nativeOrigins,
		options: { ...base, ...options, database: yield* betterAuthDatabase(), emailAndPassword, plugins: [...base.plugins, outage(lookups)] },
		roles: Roles,
	});
	const origin =
		siblingOrigins === undefined && missingOrigin === "allow"
			? {}
			: { origin: { allow: siblingOrigins ?? [], missing: missingOrigin, sameOrigin: true as const } };
	const mounted = yield* betterAuthMount({ ...auth, defaultRole }, { ...mount, ...origin }).pipe(
		Effect.provideService(Membership, outsideRequests),
		Effect.provide(Layer.mergeAll(environment, recorder.layer, settings.store.pipe(Layer.provide(Reactivity.layer)))),
	);
	const storage = yield* authTestDatabase;
	// A story's givens are people who already signed in, so they are stored without the app's hooks and list.
	const unguarded = betterAuth(
		storedRoleOptions({ ...base, database: yield* betterAuthDatabase(), secret: env.BETTER_AUTH_SECRET ?? "" }, { defaultRole: DEFAULT_ROLE }),
	);
	const fixtures = {
		$context: Promise.all([mounted.auth.$context, unguarded.$context]).then(([guarded, { internalAdapter }]) => ({ ...guarded, internalAdapter })),
	};
	aroundApi(mounted.auth, "getSession", (_headers, lookup) => {
		lookups.sessions += 1;
		return lookups.storage === "available"
			? lookup()
			: Promise.reject(Object.assign(new Error("database closed"), { cookie: "session=cookie-plaintext" }));
	});
	const { adapter, internalAdapter: guardedAdapter } = yield* Effect.promise(() => mounted.auth.$context);
	const { findAccounts } = guardedAdapter;
	guardedAdapter.findAccounts = (userId) => (lookups.provider === "down" ? Promise.reject(providerError()) : findAccounts(userId));
	const { findMany } = adapter;
	adapter.findMany = (search) => {
		const ids = search.where?.find(({ field, operator }) => field === "id" && operator === "in")?.value;
		if (Array.isArray(ids)) {
			lookups.profiles.push(ids.map(String));
		}
		return lookups.provider === "down" ? Promise.reject(providerError()) : findMany(search);
	};
	aroundApi(mounted.auth, "listUserAccounts", (_headers, lookup) => {
		lookups.accounts += 1;
		if (lookups.sessionEndsBeforeAccounts) {
			return Effect.runPromise(storage.deleteSessions).then(lookup);
		}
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
	const live = yield* LiveServer.pipe(Effect.provide(liveServerLayer.pipe(Layer.provide(Reactivity.layer))));
	const hostScope = yield* Scope.make();
	const stop = Scope.close(hostScope, Exit.void);
	yield* Effect.addFinalizer(() => stop);
	const context = yield* Layer.build(
		appHost({
			browserErrors: { includeUserId: true, log: true, requireSession: true },
			config: { ...(maxBodySize === undefined ? {} : { maxBodySize }), port: 0 },
			group: ServedApi,
			handlers,
			routes: Layer.mergeAll(
				mounted.routes,
				doorRoutes,
				requestMembers(() => settings.members),
				HttpRouter.add("GET", "/diagnostic", diagnostic.pipe(Effect.map(HttpServerResponse.text))),
			),
			services: Layer.succeed(LiveServer, live),
			sessions: Layer.succeed(SessionPolicy, sessions),
		}).pipe(Layer.provide(recorder.layer), Layer.provide(environment)),
	).pipe(Scope.provide(hostScope));
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("The app needs a TCP listener");
	}
	return {
		admitsUser: (userId: string) => mounted.admitsUser(userId).pipe(Effect.provide([environment, recorder.layer])),
		announce: live.resync(),
		auth: mounted.auth,
		base,
		baseUrl: `http://127.0.0.1:${server.address.port}`,
		declaration: auth,
		directory: yield* UserDirectory.pipe(Effect.provide(betterAuthUserDirectory(auth))),
		fixtures,
		logs: recorder.logs,
		lookups,
		preferences: yield* AccountPreferencesStore.pipe(Effect.provide(accountPreferencesStore)),
		profilesOf: (ids: readonly string[]) => userProfiles(mounted.profiles, ids).pipe(Effect.provide(recorder.layer)),
		receiver,
		revokeUnadmitted: mounted.revokeUnadmitted.pipe(Effect.provide(environment)),
		stop,
	};
});
export type Host = Effect.Success<ReturnType<typeof startHost>>;
