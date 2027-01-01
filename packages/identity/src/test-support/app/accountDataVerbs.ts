import { Data, Effect, Predicate, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { errorWords } from "@shivaedev/test-story/server/answers.ts";
import { accountData } from "#server/better-auth/accountData.ts";
import { type Callers, stored } from "#test/app/callers.ts";
import type { Host } from "#test/app/host.ts";
import { type ownedModels, reported } from "#test/app/ownedModels.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

class AbandonedDeletion extends Data.TaggedError("AbandonedDeletion") {}

const Owner = Schema.Struct({ owner: Schema.NullOr(Schema.String) });
const Table = Schema.Struct({ name: Schema.String });

// The host collects the models of its repositories, and an application's Layers report them while it starts.
export function inHost<A, E, R>(host: Host, effect: Effect.Effect<A, E, R>) {
	return Effect.provideService(effect, RepositoryModels, host.models);
}

function refusalWords(error: unknown) {
	return Predicate.hasProperty(error, "_tag") && ["BadRequest", "PreconditionFailed", "TooManyRequests"].includes(String(error._tag))
		? `${errorWords(error)}: ${Predicate.hasProperty(error, "message") ? String(error.message) : "no message"}`
		: errorWords(error);
}
function reasonOr<E extends { readonly message: string }, R>(run: Effect.Effect<unknown, E, R>, done: string) {
	return Effect.match(run, { onFailure: ({ message }) => message, onSuccess: () => done });
}

export function accountDataVerbs({ answerTo, host, idOf, named, rpc }: Callers) {
	const data = accountData(host.declaration);
	const check = reasonOr(data.check, "covered");
	function erase(name: string) {
		return reasonOr(data.eraseOwnedRows(idOf(name)), "erased");
	}
	function deletes(name: string, proof: { readonly email: string } | { readonly password: Redacted.Redacted }) {
		return answerTo({ cookie: name }, (ask) => Effect.as(ask("identity.account.delete", proof), "deleted"), { words: refusalWords });
	}
	return {
		accountPageOf: (name: string) => rpc({ cookie: name }, (ask) => ask("identity.account.profile", undefined)),
		announcedKeys: () => host.announced.map((key) => named(String(key))),
		checksCoverage: () => inHost(host, check),
		copyLinkOf: (name: string) => rpc({ cookie: name }, (ask) => ask("identity.account.copyLink", undefined)),
		deletesAccount: (name: string, password = CURRENT_PASSWORD) => deletes(name, { password: Redacted.make(password) }),
		deletesAccountNaming: (name: string, email: string) => deletes(name, { email }),
		erases: (name: string) => inHost(host, erase(name)),
		erasesInFailedTransaction: (name: string) =>
			inHost(
				host,
				transact(Effect.andThen(data.eraseOwnedRows(idOf(name)), Effect.fail(new AbandonedDeletion()))).pipe(
					Effect.catchTag("AbandonedDeletion", () => Effect.succeed("rolled back")),
				),
			),
		gainsRepository: (model: keyof typeof ownedModels) => inHost(host, reported(model)),
		opensCopyLink: (path: string) =>
			Effect.promise(async (signal) => {
				const response = await fetch(`${host.baseUrl}${path}`, { signal });
				return { answer: response.ok ? "a file" : `HTTP ${response.status}`, text: await response.text() };
			}),
		ownersIn: Effect.fnUntraced(function* (...tables: readonly string[]) {
			const sql = yield* SqlClient.SqlClient;
			const owners = yield* Effect.forEach(tables, (table) => readSql(Owner)`select user_id as owner from ${sql(table)}`);
			return Object.fromEntries(tables.map((table, index) => [table, (owners[index] ?? []).map(({ owner }) => named(owner ?? "nobody")).toSorted()]));
		}),
		scriptHandlesAccount: (name: string) => Effect.all({ check, erase: erase(name) }),
		storedCodes: () =>
			Effect.map(
				stored(({ verifications }) => verifications),
				(codes) => codes.map(({ identifier }) => named(identifier)).toSorted(),
			),
		// Every table with a row that still holds the person's id or address, whether or not a key ties it to them.
		tablesNaming: Effect.fnUntraced(function* (name: string) {
			const sql = yield* SqlClient.SqlClient;
			const tables = yield* readSql(
				Table,
			)`select table_name as name from information_schema.tables where table_schema = current_schema() order by table_name`;
			const naming = yield* Effect.filter(tables, (table) =>
				Effect.map(
					sql`select 1 from ${sql(table.name)} as stored where strpos(stored::text, ${idOf(name)}) > 0 or strpos(stored::text, ${emailOf(name)}) > 0`,
					(rows) => rows.length > 0,
				),
			);
			return naming.map((table) => table.name);
		}),
	};
}
