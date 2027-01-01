import { type BetterAuthPlugin, betterAuth } from "better-auth";
import { ConfigProvider, Context, Effect, Exit, Layer, Option, Scope, Struct } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as Reactivity from "effect/reactivity/Reactivity";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { bareHost } from "@shivaedev/server/test-support/bareHost.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import { AccountClock } from "#server/account-clock/service.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { accountPreferences } from "#server/accountPreferences.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { storedRoleOptions } from "#server/better-auth/storedRoleOptions.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { betterAuthUserDirectory } from "#server/better-auth/userDirectory.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { UserDirectory } from "#server/UserDirectory.ts";
import { diagnostic, handlers, ServedApi } from "#test/app/api.ts";
import { DEFAULT_ROLE } from "#test/app/database.ts";
import { DeskRule } from "#test/app/desk-rule/service.ts";
import { helper } from "#test/app/helper.ts";
import { Membership, outsideRequests, requestMembers } from "#test/app/membership.ts";
import { ownRoutes } from "#test/app/ownRoutes.ts";
import { Roles } from "#test/app/roles.ts";
import type { AppSettings } from "#test/app/settings.ts";
import { aroundApi } from "#test/better-auth/aroundApi.ts";
import { recordPublished } from "#test/recordPublished.ts";

export const OUTAGE_WORDS = "The members' desk is closed for a moment. Try again soon.";

class HostModels extends Context.Service<HostModels, typeof RepositoryModels.Service>()("@shivaedev/identity/test/HostModels") {}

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

export const mountAuth = Effect.fnUntraced(function* (settings: AppSettings, plugins: readonly BetterAuthPlugin[] = []) {
	const { base, codes, env, guests, missingOrigin, mount, nativeOrigins, options, providers, roles = Roles, siblingOrigins, signUp } = settings;
	const emailAndPassword = { ...base.emailAndPassword, enabled: codes === undefined, ...options.emailAndPassword };
	const auth = defineAuth({
		codes,
		defaultRole: DEFAULT_ROLE,
		guests,
		nativeOrigins,
		options: { ...base, ...options, emailAndPassword, plugins: [...base.plugins, ...(options.plugins ?? []), ...plugins] },
		providers,
		roles,
		signUp,
	});
	const origin =
		siblingOrigins === undefined && missingOrigin === "allow"
			? {}
			: { origin: { allow: siblingOrigins ?? [], missing: missingOrigin, sameOrigin: true as const } };
	const mounted = yield* betterAuthMount(auth, { ...mount, ...origin }).pipe(
		Effect.provide(accountPreferences().ports),
		Effect.provideService(Membership, outsideRequests),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env))),
	);
	return { auth, mounted };
});

export const startHost = Effect.fn("App.startHost")(function* (settings: AppSettings) {
	const { base, dayStart, env, handOvers, maxBodySize } = settings;
	const environment = ConfigProvider.layer(ConfigProvider.fromEnvRecord(env));
	const openSessions: number[] = [];
	const lookups = {
		accounts: 0,
		openSessions,
		provider: "available",
		sessionEndsBeforeAccounts: false,
		sessions: 0,
		storage: "available",
	};
	const recorder = yield* logRecorder;
	const receiver = yield* otlpReceiver({});
	Object.assign(env, { "OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url, "OTEL_EXPORTER_OTLP_PROTOCOL": "http/json" });
	const announced: unknown[] = [];
	const shredded: string[] = [];
	const { auth, mounted } = yield* mountAuth(settings, [outage(lookups)]).pipe(
		Effect.provide([recorder.layer, Layer.succeed(ChangeObserver, recordPublished(announced))]),
	);
	const storage = yield* authTestDatabase;
	// A story's givens are people who already signed in, so they are stored without the app's hooks and list.
	const unguarded = betterAuth(
		storedRoleOptions({ ...base, database: yield* betterAuthDatabase(), secret: env.BETTER_AUTH_SECRET ?? "" }, { defaultRole: DEFAULT_ROLE }),
	);
	const fixtures = {
		$context: Promise.all([mounted.auth.$context, unguarded.$context]).then(([guarded, { internalAdapter }]) => ({ ...guarded, internalAdapter })),
	};
	function whileStored<A>(lookup: () => Promise<A>) {
		return lookups.storage === "available"
			? lookup()
			: Promise.reject(Object.assign(new Error("database closed"), { cookie: "session=cookie-plaintext" }));
	}
	aroundApi(mounted.auth, "getSession", (_headers, lookup) => {
		lookups.sessions += 1;
		return whileStored(lookup);
	});
	const { internalAdapter: guardedAdapter } = yield* Effect.promise(() => mounted.auth.$context);
	const { findAccounts, findSessions } = guardedAdapter;
	guardedAdapter.findSessions = (tokens, options) => {
		openSessions.push(tokens.length);
		return whileStored(() => findSessions(tokens, options));
	};
	guardedAdapter.findAccounts = (userId) => (lookups.provider === "down" ? Promise.reject(providerError()) : findAccounts(userId));
	aroundApi(mounted.auth, "listUserAccounts", (_headers, lookup) => {
		lookups.accounts += 1;
		if (lookups.sessionEndsBeforeAccounts) {
			return Effect.runPromise(storage.deleteSessions).then(lookup);
		}
		return lookup();
	});
	const sessions: SessionPolicy["Service"] = {
		...(settings.roles === undefined ? Struct.omit(mounted.sessions, ["roles"]) : mounted.sessions),
		provider: {
			get: (headers) => Effect.map(mounted.sessions.provider.get(headers), Option.map(settings.session)),
		},
	};
	const reactivity = yield* Reactivity.make;
	const live = yield* LiveServer.pipe(Effect.provide(LiveServer.layer), Effect.provideService(Reactivity.Reactivity, reactivity));
	const hostScope = yield* Scope.make();
	const stop = Scope.close(hostScope, Exit.void);
	yield* Effect.addFinalizer(() => stop);
	const context = yield* Layer.build(
		bareHost({
			config: { ...(maxBodySize === undefined ? {} : { maxBodySize }), port: 0 },
			group: ServedApi,
			handlers,
			routes: Layer.mergeAll(
				mounted.routes,
				requestMembers(() => settings.members),
				helper,
				ownRoutes(shredded),
				HttpRouter.add("GET", "/diagnostic", diagnostic.pipe(Effect.map(HttpServerResponse.text))),
			),
			services: Layer.mergeAll(
				accountPreferences(dayStart === undefined ? {} : { dayStart }).ports,
				mounted.sessions.accountDeletion.pipe(Layer.provide(handOvers)),
				DeskRule.layer.pipe(Layer.provide(betterAuthUserDirectory(auth))),
				Layer.effect(HostModels)(RepositoryModels),
				Layer.succeed(ChangeObserver, recordPublished(announced)),
				Layer.succeed(LiveServer, live),
				Layer.succeed(Reactivity.Reactivity, reactivity),
				Layer.succeed(BoundaryWording, { unavailable: OUTAGE_WORDS }),
			),
			sessions: Layer.succeed(SessionPolicy, sessions),
		}).pipe(Layer.provide(recorder.layer), Layer.provide(environment)),
	).pipe(Scope.provide(hostScope));
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	return {
		admitsUser: (userId: string) => mounted.admitsUser(userId).pipe(Effect.provide([environment, recorder.layer])),
		announce: live.resync(),
		announced,
		auth: mounted.auth,
		base,
		baseUrl: HttpServer.formatAddress(server.address),
		clock: Context.get(context, AccountClock),
		declaration: auth,
		deletion: Context.get(context, AccountDeletion),
		directory: yield* UserDirectory.pipe(Effect.provide(betterAuthUserDirectory(auth))),
		fixtures,
		logs: recorder.logs,
		lookups,
		models: Context.get(context, HostModels),
		preferences: Context.get(context, AccountPreferencesStore),
		receiver,
		shredded,
		stop,
	};
});
export type Host = Effect.Success<ReturnType<typeof startHost>>;
