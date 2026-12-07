import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { Clock, Config, ConfigProvider, type Duration, Effect, Layer, Option, Redacted } from "effect";
import { Headers as HttpHeaders } from "effect/http";
import * as TestClock from "effect/testing/TestClock";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { signedInUser, signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { SessionUser } from "#identity.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { listSessions } from "#server/better-auth/sessionAdministration.ts";
import { sweepExpiredSessions } from "#server/better-auth/sweepExpiredSessions.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { withSessionUser } from "#server/session.ts";
import { ManageSessions } from "#sessionPermissions.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { databaseUrl, postgres } from "#test/postgres.ts";

type Person = "alice" | "bob";
const Roles = roleSet(role("admin", [ManageSessions]));

export const sessionClock = storyKit({
	// Keep provider time at sign-in so identity's expiry check leaves cleanup to the worker sweep.
	around: (effect) => Effect.flatMap(Clock.currentTimeMillis, (now) => withIdentityDatabase(effect, () => now)),
	clock: storyClock,
	*create() {
		const database = yield* betterAuthDatabase();
		const options = {
			"baseURL": "http://localhost:3000",
			database,
			logger: { disabled: true },
			plugins: [testUtils()],
			session: { cookieCache: { enabled: false }, disableSessionRefresh: true, expiresIn: 3600 },
		};
		yield* migrateBetterAuth({ defaultRole: "admin", options });
		const mounted = yield* betterAuthMount(
			{ defaultRole: "admin", options, roles: Roles },
			{ secret: Config.succeed(Redacted.make("session-clock-story-secret-with-at-least-32-characters")) },
		)
			.pipe(Effect.provide(memoryStore))
			.pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "AUTH_RATE_LIMIT_ENABLED": "false" } }))));
		const alice = yield* signedInUser(mounted.auth, { email: "alice@clock.test", name: "alice" });
		const longerLived = betterAuth({ ...mounted.auth.options, session: { ...options.session, expiresIn: 7200 } });
		const bob = yield* signedInUser(longerLived, { email: "bob@clock.test", name: "bob" });
		return {
			accounts: { alice, bob },
			extraSession: Option.none<{ readonly id: string; readonly expiresAt: Date }>(),
			mounted,
			storage: yield* authTestDatabase,
			swept: Option.none<number>(),
		};
	},
	layer: postgres,
	name: "session clock",
	runIf: databaseUrl !== undefined,
	stages: [],
	verbs: (engine, story) => {
		const { accounts, mounted, storage } = engine;
		function protectedRequest(person: Person) {
			return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
				effect.pipe(
					withSessionUser(HttpHeaders.fromInput(accounts[person].headers), "story.profile"),
					Effect.provide(Layer.succeed(SessionPolicy, { ...mounted.sessions, origin: () => true })),
				);
		}
		return {
			clockReachesExpiry: (millisecondsAfter = 0) => {
				story.tell(`the test clock reaches ${millisecondsAfter} milliseconds after alice's session expiry`);
				return TestClock.setTime(accounts.alice.session.expiresAt.getTime() + millisecondsAfter);
			},
			extraSession: () => Effect.sync(() => Option.getOrThrow(engine.extraSession)),
			listedSessions: () =>
				listSessions({ limit: 100 }).pipe(
					protectedRequest("bob"),
					Effect.map(({ sessions }) => sessions.map(({ user }) => user.name).sort()),
				),
			mintAnotherSession: () =>
				Effect.gen(function* () {
					story.tell("alice starts another signed-in session");
					const context = yield* Effect.promise(() => mounted.auth.$context);
					const login = yield* Effect.promise(() => context.test.login({ userId: accounts.alice.user.id }));
					engine.extraSession = Option.some({ expiresAt: login.session.expiresAt, id: login.session.id });
				}),
			mintedSession: (person: Person) => Effect.sync(() => ({ expiresAt: accounts[person].session.expiresAt, id: accounts[person].session.id })),
			providerSession: (person: Person) => Effect.promise(() => mounted.auth.api.getSession({ headers: accounts[person].headers })),
			request: (person: Person) => {
				story.tell(`${person} makes a protected request with the minted cookie`);
				return Effect.map(SessionUser, (user) => user.name).pipe(protectedRequest(person), answered);
			},
			requestUserId: (person: Person) => Effect.map(SessionUser, (user) => user.id).pipe(protectedRequest(person)),
			signOut: (person: Person) => {
				story.tell(`${person} signs out`);
				return Effect.promise(() => mounted.auth.api.signOut({ headers: accounts[person].headers }));
			},
			signsInAgain: (person: Person) =>
				Effect.gen(function* () {
					story.tell(`${person} signs in again`);
					accounts[person] = yield* signInAgain(mounted.auth, accounts[person].user.id);
				}),
			storedSessions: (person: Person) => storage.sessionsFor(accounts[person].user.id),
			sweep: () =>
				Effect.gen(function* () {
					story.tell("the worker sweeps expired sessions");
					engine.swept = Option.some(yield* sweepExpiredSessions);
				}),
			sweptSessions: () => Effect.sync(() => Option.getOrThrow(engine.swept)),
			timePasses: (duration: Duration.Input) => {
				story.tell(`${duration} pass on the test clock`);
				return TestClock.adjust(duration);
			},
		};
	},
});
