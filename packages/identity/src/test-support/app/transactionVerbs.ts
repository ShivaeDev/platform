import { Data, Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator, SqlClient } from "effect/sql";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { ChangeObserver, transact } from "@shivaedev/sql/transact.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { DEFAULT_ROLE } from "#test/app/database.ts";
import { type Host, mountAuth } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import { answerWords } from "#test/app/signInVerbs.ts";
import { type State, started } from "#test/app/state.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";
import { recordPublished } from "#test/recordPublished.ts";

class RegistrationCancelled extends Data.TaggedError("RegistrationCancelled")<{ readonly answer: string }> {}

function signUp(auth: Host["auth"], name: string) {
	return Effect.promise(async () => {
		const response = await auth.api.signUpEmail({ asResponse: true, body: { email: emailOf(name), name, password: CURRENT_PASSWORD } });
		return answerWords(response.status, await response.text(), "signed up");
	});
}

export function transactionVerbs(state: State, tell: (line: string) => void) {
	const host = started(state);
	// An adapter that is built inside a transaction works on the transaction's own connection.
	const ownAuth = Effect.gen(function* () {
		const { mounted } = yield* mountAuth(state.settings, yield* betterAuthDatabase());
		return mounted.auth;
	});
	return {
		announcedLists: () => Effect.sync(() => host.announced.filter((key) => typeof key === "string" && !key.includes(":"))),
		// The app stores its own registration and signs the person up in one transaction.
		registers: Effect.fnUntraced(function* (
			name: string,
			through: "the running app" | "auth built in the transaction",
			ending: "commits" | "rolls back",
		) {
			tell(`${name} registers in a transaction of the app, which signs up through ${through} and then ${ending}`);
			return yield* Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`insert into registrations (name) values (${name})`;
				const answer = yield* signUp(through === "the running app" ? host.auth : yield* ownAuth, name);
				return ending === "commits" ? answer : yield* new RegistrationCancelled({ answer });
			}).pipe(
				transact(),
				Effect.catchTag("RegistrationCancelled", ({ answer }) => Effect.succeed(answer)),
				Effect.provideService(ChangeObserver, recordPublished(host.announced)),
			);
		}),
		registersInMigration: Effect.fnUntraced(function* (name: string) {
			tell(`a numbered migration adds an auth column, signs ${name} up and then stores a registration`);
			const options = { ...host.declaration.options, user: { additionalFields: { nickname: { required: false, type: "string" } } } } as const;
			const register = Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options });
				yield* signUp(yield* ownAuth, name);
				const [member] = yield* (yield* authTestDatabase).userRoles;
				yield* sql`insert into registrations (name) values (${`${name}, ${member?.role ?? "no role"}`})`;
			});
			return yield* migratePostgres({
				loader: Migrator.fromRecord({ "0003_register": Effect.scoped(register).pipe(Effect.provide(Reactivity.layer)) }),
				lockTimeout: "2 seconds",
			}).pipe(Effect.timeout("10 seconds"));
		}),
		registrations: () =>
			Effect.map(
				Effect.flatMap(SqlClient.SqlClient, (sql) => sql<{ name: string }>`select name from registrations order by name`),
				(rows) => rows.map(({ name }) => name),
			),
		storedNotes: () =>
			Effect.map(
				Effect.flatMap(SqlClient.SqlClient, (sql) => sql<{ note: string }>`select note from hook_notes order by note`),
				(rows) => rows.map(({ note }) => note),
			),
	};
}
