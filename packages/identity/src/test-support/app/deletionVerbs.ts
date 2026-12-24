import { Effect, Predicate, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { answered, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import type { Callers } from "#test/app/callers.ts";
import { client } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

const Table = Schema.Struct({ name: Schema.String });

// The person reads a refusal's own words, so the readout keeps them.
function refusalWords(error: unknown) {
	return Predicate.hasProperty(error, "_tag") && ["BadRequest", "PreconditionFailed", "TooManyRequests"].includes(String(error._tag))
		? `${errorWords(error)}: ${Predicate.hasProperty(error, "message") ? String(error.message) : "no message"}`
		: errorWords(error);
}

export function deletionVerbs(host: Host, { account, headersOf, named }: Callers, tell: (line: string) => void) {
	return {
		announcedKeys: () => Effect.sync(() => host.announced.map((key) => named(String(key)))),
		deletesAccount: Effect.fnUntraced(function* (name: string, password = CURRENT_PASSWORD) {
			tell(`${name} asks to delete the account and confirms it with ${password === CURRENT_PASSWORD ? "the right password" : "another password"}`);
			const rpc = yield* client(host, headersOf({ cookie: name }));
			return yield* answered(Effect.as(rpc("identity.account.delete", { password: Redacted.make(password) }), "deleted"), refusalWords);
		}),
		deletesAccountNaming: Effect.fnUntraced(function* (name: string, email: string) {
			tell(`${name}, who has no password, asks to delete the account and enters the address ${email}`);
			const rpc = yield* client(host, headersOf({ cookie: name }));
			return yield* answered(Effect.as(rpc("identity.account.delete", { email }), "deleted"), refusalWords);
		}),
		storedCodes: () =>
			Effect.map(
				Effect.flatMap(authTestDatabase, (storage) => storage.verifications),
				(codes) => codes.map(({ identifier }) => named(identifier)).toSorted(),
			),
		// Every table with a row that still holds the person's id or address, whether or not a key ties it to them.
		tablesNaming: Effect.fnUntraced(function* (name: string) {
			const sql = yield* SqlClient.SqlClient;
			const { id } = account(name).user;
			const tables = yield* readSql(
				Table,
			)`select table_name as name from information_schema.tables where table_schema = current_schema() order by table_name`;
			const rows = yield* Effect.forEach(
				tables,
				(table) =>
					sql`select 1 from ${sql(table.name)} as stored where strpos(stored::text, ${id}) > 0 or strpos(stored::text, ${emailOf(name)}) > 0`,
			);
			return tables.filter((_table, index) => rows[index]?.length !== 0).map((table) => table.name);
		}),
	};
}
