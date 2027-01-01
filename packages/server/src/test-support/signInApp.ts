import { DateTime, type Duration, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { AccountDeletion } from "@shivaedev/identity/server/AccountDeletion.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { authTestDatabase } from "@shivaedev/identity/server/better-auth/testDatabase.ts";
import { keepDeleted } from "@shivaedev/sql/keepDeleted.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { startedWorker } from "@shivaedev/test-kits/host/startedWorker.ts";
import { storyMigration } from "@shivaedev/test-kits/host/storyMigration.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appModules } from "#appModules.ts";
import { sessions } from "#test/club/sessions.ts";
import { Roles } from "#test/notes-app/access.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

const options = { emailAndPassword: { enabled: true } };
const auth = defineAuth({ defaultRole: "member", options, roles: Roles });
const withGuests = defineAuth({ defaultRole: "member", guests: { name: "Guest", role: "member" }, options, roles: Roles });
const withoutRoles = defineAuth({ options });
const accountDeletion = Layer.succeed(AccountDeletion, { delete: () => Effect.void, erase: () => Effect.void });
const web = Effect.succeed({ sessions: { ...sessions, accountDeletion } });

// The process of each app that sweeps what has expired.
const SWEEPERS = {
	"a worker": startedWorker({ auth, database: {}, jobs: { runIn: "worker" } }),
	"a worker of an app with guests": startedWorker({ auth: withGuests, database: {}, jobs: { runIn: "worker" } }),
	"the web server": startedHost({ auth, database: {}, jobs: { runIn: "web" } }, web),
	"the web server of an app without roles": startedHost(
		{ auth: withoutRoles, database: {}, jobs: { runIn: "web" }, modules: appModules([{ admin: [Sessions], name: "own" }]) },
		web,
	),
};

interface State {
	sweeper: keyof typeof SWEEPERS;
	timePasses: (duration: Duration.Input) => Effect.Effect<void, unknown, SqlClient.SqlClient>;
}

const people = Effect.fnUntraced(function* (first: "becomesGuest" | "expireSessions") {
	const database = yield* authTestDatabase;
	yield* database.strangersWithSessions(2);
	yield* database[first]("stranger-1");
});

// An app whose people sign in, with the one process that runs its jobs.
export const signInApp = storyKit({
	after: {
		configured: Effect.fnUntraced(function* (state: State) {
			const signIn = state.sweeper === "a worker of an app with guests" ? withGuests : auth;
			yield* (yield* authTestDatabase).migrate(signIn);
			yield* storyMigration({ auth: signIn, database: {}, jobs: { runIn: "worker" } }, (yield* PostgresTestDatabase).url);
			state.timePasses = (yield* SWEEPERS[state.sweeper]).timePasses;
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const state: State = { sweeper: "a worker", timePasses: () => Effect.void };
		return state;
	},
	layer: postgres,
	name: "sign-in app",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (state, { tell }) => ({
		daysPass: (days: number) => {
			tell(`${days} days pass`);
			return state.timePasses(`${days} days`);
		},
		deletesList: Effect.fnUntraced(function* (name: string) {
			tell(`somebody deletes the list ${name}, in a table that keeps deleted rows`);
			const sql = yield* SqlClient.SqlClient;
			yield* sql`create table lists (id integer generated always as identity primary key, name text not null)`;
			yield* keepDeleted("lists");
			yield* sql`insert into lists (name, deleted_at) values (${name}, ${DateTime.formatIso(yield* DateTime.now)})`;
		}),
		guestAndMember: () => {
			tell("two people come, and the first is a guest");
			return people("becomesGuest");
		},
		signedInTwo: () => {
			tell("two people sign in, and the session of the first expires");
			return people("expireSessions");
		},
		storedLists: () =>
			Effect.map(
				SqlClient.SqlClient.use((sql) => readSql(Schema.Struct({ name: Schema.String }))`select name from ${sql("lists_with_deleted")}`),
				(stored) => stored.map(({ name }) => name),
			),
		storedSessions: () =>
			Effect.map(
				Effect.flatMap(authTestDatabase, (database) => database.sessions),
				(stored) => stored.map(({ userId }) => userId),
			),
	}),
});

export function sweptBy(sweeper: State["sweeper"]) {
	return signInApp.trait("configured", `${sweeper} removes what has expired`, (state) => {
		state.sweeper = sweeper;
	});
}
