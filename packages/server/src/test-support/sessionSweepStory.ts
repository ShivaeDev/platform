import { ConfigProvider, Effect, Layer, Redacted, type Scope } from "effect";
import { Migrator } from "effect/sql";
import { TestClock } from "effect/testing";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { authTestDatabase } from "@shivaedev/identity/server/better-auth/testDatabase.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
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
	runIn: "web" | "worker";
	signInHasRoles: boolean;
	readonly testing: ReturnType<typeof makePgBossTesting>;
}

const options = { emailAndPassword: { enabled: true } };
const auth = defineAuth({ defaultRole: "member", options, roles: Roles });
const withoutRoles = defineAuth({ options });
const ownSessionsPage = appModules([{ admin: [Sessions], name: "own" }]);

export const sessionSweep = storyKit({
	after: {
		configured: Effect.fnUntraced(function* ({ runIn, signInHasRoles, testing }) {
			const { url } = yield* PostgresTestDatabase;
			const settings = ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(url), "PORT": "0" } }));
			const client = pgBossLayer({ connectionString: url }).pipe(Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)));
			const app = {
				auth,
				database: {},
				modules: appModules([{ migrations: { components: [pgBossSchema()], loader: Migrator.fromRecord({}) }, name: "jobs" }]),
			} as const satisfies AppDescription;
			yield* (yield* authTestDatabase).migrate(auth);
			yield* migrateApp(app).pipe(Effect.provide(settings));
			const host =
				runIn === "worker"
					? workerHost({ ...app, jobs: { client, runIn } })
					: webHost({ ...app, jobs: { client, runIn } }, Effect.succeed({ policy: "loopback" }));
			const plain = webHost(
				{ auth: withoutRoles, database: {}, jobs: { client, runIn: "web" }, modules: ownSessionsPage },
				Effect.succeed({ sessions }),
			);
			yield* Layer.build(Layer.provide(signInHasRoles ? host : plain, settings));
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<State, never, Scope.Scope> {
		return { runIn: "worker", signInHasRoles: true, testing: makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) }) };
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
