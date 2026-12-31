import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { changeSettings } from "#test/app/settings.ts";
import { app } from "#test/app/story.ts";

const tables = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table if not exists registrations (name text primary key)`;
	yield* sql`create table if not exists hook_notes (note text primary key)`;
});

function note(text: string) {
	return Effect.flatMap(SqlClient.SqlClient, (sql) => sql`insert into hook_notes (note) values (${text})`).pipe(Effect.asVoid, Effect.orDie);
}

export const registrationTable = app.trait("configured", "the app stores its own registrations", () => tables);

export function hooksWriteNotes({ refuse }: { readonly refuse?: string } = {}) {
	const line = `the app's hooks write a note for each new user and account${refuse === undefined ? "" : `, and then refuse ${refuse}'s account`}`;
	return app.trait("configured", line, function* ({ settings }) {
		yield* tables;
		let joining = "nobody";
		const beforeAccount = Effect.fnUntraced(function* () {
			yield* note(`an account for ${joining}`);
			if (joining === refuse) {
				return yield* Effect.fail({ code: "ACCOUNT_REFUSED", message: "Account registration refused" });
			}
		});
		function remember({ name }: { readonly name: string }) {
			return Effect.sync(() => {
				joining = name;
			});
		}
		const user = { create: { after: ({ name }: { readonly name: string }) => note(`the user ${name}`), before: remember } };
		changeSettings(settings, { mount: { databaseHooks: { account: { create: { before: beforeAccount } }, user } } });
	});
}

export const signOutDuringRefresh = app.trait(
	"configured",
	"every check of the session at the auth route renews it, and a sign-out in another tab deletes the session meanwhile",
	function* ({ settings }) {
		const storage = yield* authTestDatabase;
		changeSettings(settings, {
			mount: { databaseHooks: { session: { update: { before: () => Effect.orDie(storage.deleteSessions) } } } },
			options: { session: { updateAge: 0 } },
		});
	},
);
