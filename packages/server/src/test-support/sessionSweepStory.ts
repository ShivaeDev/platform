import { ConfigProvider, Effect, Layer, Redacted, type Scope } from "effect";
import { TestClock } from "effect/testing";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { authTestDatabase } from "@shivaedev/identity/server/better-auth/testDatabase.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AppDescription } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import { migrateApp } from "#migrateApp.ts";
import { sessions } from "#test/defined-modules/sessions.ts";
import { Roles } from "#test/notes-app/access.ts";
import { postgres, testDatabase } from "#test/postgres.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

interface State {
	guestsMayTry: boolean;
	runIn: "web" | "worker";
	signInHasRoles: boolean;
	readonly testing: ReturnType<typeof makePgBossTesting>;
}

const options = { emailAndPassword: { enabled: true } };
const auth = defineAuth({ defaultRole: "member", options, roles: Roles });
const withGuests = defineAuth({ defaultRole: "member", guests: { name: "Guest", role: "member" }, options, roles: Roles });
const withoutRoles = defineAuth({ options });
const ownSessionsPage = appModules([{ admin: [Sessions], name: "own" }]);

export const sessionSweep = storyKit({
	after: {
		configured: Effect.fnUntraced(function* ({ guestsMayTry, runIn, signInHasRoles, testing }) {
			const { url } = yield* PostgresTestDatabase;
			const settings = ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(url), "PORT": "0" } }));
			const replacements = Layer.succeed(JobsClientFactory, testing.clientFactory);
			const signIn = guestsMayTry ? withGuests : auth;
			const app = { auth: signIn, database: {}, jobs: { runIn }, replacements } as const satisfies AppDescription;
			yield* (yield* authTestDatabase).migrate(signIn);
			yield* migrateApp(app).pipe(Effect.provide(settings));
			const host = runIn === "worker" ? workerHost({ ...app, jobs: { runIn } }) : webHost(app, Effect.succeed({ policy: "loopback" }));
			const plain = webHost(
				{ auth: withoutRoles, database: {}, jobs: { runIn: "web" }, modules: ownSessionsPage, replacements },
				Effect.succeed({ sessions }),
			);
			yield* signInHasRoles ? Layer.build(Layer.provide(host, settings)) : Layer.build(Layer.provide(plain, settings));
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<State, never, Scope.Scope> {
		return {
			guestsMayTry: false,
			runIn: "worker",
			signInHasRoles: true,
			testing: makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) }),
		};
	},
	layer: postgres,
	name: "session sweep",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: ({ testing }, story) => ({
		aDayPasses: () => {
			story.tell("a day passes");
			return testing.timePasses("1 day");
		},
		guestAndMember: Effect.fnUntraced(function* () {
			story.tell("two people come, and the first is a guest");
			const database = yield* authTestDatabase;
			yield* database.strangersWithSessions(2);
			yield* database.becomesGuest("stranger-1");
		}),
		signedInTwo: Effect.fnUntraced(function* () {
			story.tell("two people sign in, and the session of the first expires");
			const database = yield* authTestDatabase;
			yield* database.strangersWithSessions(2);
			yield* database.expireSessions("stranger-1");
		}),
		storedSessions: () =>
			Effect.flatMap(authTestDatabase, (database) => database.sessions).pipe(Effect.map((stored) => stored.map(({ userId }) => userId))),
	}),
});

export const strangersMayTry = sessionSweep.trait("configured", "strangers may try the app as a guest", (state) => {
	state.guestsMayTry = true;
});

export const jobsRunInTheWebServer = sessionSweep.trait("configured", "the web server runs the jobs", (state) => {
	state.runIn = "web";
});

export const signInWithoutRoles = sessionSweep.trait(
	"configured",
	"the sign-in has no roles, and the app lists the Sessions page itself",
	(state) => {
		state.signInHasRoles = false;
	},
);
