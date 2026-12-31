import { Data, Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator, SqlClient } from "effect/sql";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { ChangeObserver, transact } from "@shivaedev/sql/transact.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { answerWords } from "#test/app/answerWords.ts";
import { type Callers, stored } from "#test/app/callers.ts";
import { DEFAULT_ROLE } from "#test/app/database.ts";
import { type Host, mountAuth } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";
import { recordPublished } from "#test/recordPublished.ts";

class RegistrationCancelled extends Data.TaggedError("RegistrationCancelled")<{ readonly answer: string }> {}

function signUp(auth: Host["auth"], name: string) {
	return Effect.promise(async () => {
		const response = await auth.api.signUpEmail({ asResponse: true, body: { email: emailOf(name), name, password: CURRENT_PASSWORD } });
		return answerWords(response.status, await response.text(), "signed up");
	});
}

const texts = Effect.fnUntraced(function* (table: string, column: string) {
	const sql = yield* SqlClient.SqlClient;
	return (yield* sql<{ text: string }>`select ${sql(column)} as text from ${sql(table)} order by 1`).map(({ text }) => text);
});

export function transactionVerbs({ host, state }: Callers) {
	// An adapter that is built inside a transaction works on the transaction's own connection.
	const ownAuth = Effect.map(mountAuth(state.settings), ({ mounted }) => mounted.auth);
	return {
		announcedLists: () => host.announced.filter((key) => typeof key === "string" && !key.includes(":")),
		// The app stores its own registration and signs the person up in one transaction.
		registers: (name: string, through: "the running app" | "auth built in the transaction", ending: "commits" | "rolls back") =>
			Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`insert into registrations (name) values (${name})`;
				const answer = yield* signUp(through === "the running app" ? host.auth : yield* ownAuth, name);
				return ending === "commits" ? answer : yield* new RegistrationCancelled({ answer });
			}).pipe(
				transact(),
				Effect.catchTag("RegistrationCancelled", ({ answer }) => Effect.succeed(answer)),
				Effect.provideService(ChangeObserver, recordPublished(host.announced)),
			),
		registersInMigration: (name: string) => {
			const options = { ...host.declaration.options, user: { additionalFields: { nickname: { required: false, type: "string" } } } } as const;
			const register = Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options });
				yield* signUp(yield* ownAuth, name);
				const [member] = yield* stored(({ userRoles }) => userRoles);
				yield* sql`insert into registrations (name) values (${`${name}, ${member?.role ?? "no role"}`})`;
			});
			return migratePostgres({
				loader: Migrator.fromRecord({ "0003_register": Effect.scoped(register).pipe(Effect.provide(Reactivity.layer)) }),
				lockTimeout: "2 seconds",
			}).pipe(Effect.timeout("10 seconds"));
		},
		registrations: () => texts("registrations", "name"),
		storedNotes: () => texts("hook_notes", "note"),
	};
}
