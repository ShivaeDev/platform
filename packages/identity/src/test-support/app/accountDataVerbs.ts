import { Data, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { accountData } from "#server/better-auth/accountData.ts";
import type { Callers } from "#test/app/callers.ts";
import { client } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";
import { ownedModels } from "#test/app/ownedModels.ts";

class AbandonedDeletion extends Data.TaggedError("AbandonedDeletion") {}

const Owner = Schema.Struct({ owner: Schema.NullOr(Schema.String) });

// The host collects the models of its repositories, and an application's Layers report them while it starts.
export function inHost<A, E, R>(host: Host, effect: Effect.Effect<A, E, R>) {
	return Effect.provideService(effect, RepositoryModels, host.models);
}

export function accountDataVerbs(host: Host, { account, headersOf, named }: Callers, tell: (line: string) => void) {
	const data = accountData(host.declaration);
	function idOf(name: string) {
		return account(name).user.id;
	}
	function reasonOr<A, E extends { readonly message: string }, R>(run: Effect.Effect<unknown, E, R>, done: A) {
		return run.pipe(
			Effect.as(done),
			Effect.catch((error) => Effect.succeed(error.message)),
		);
	}
	return {
		accountPageOf: Effect.fnUntraced(function* (name: string) {
			tell(`${name} opens the account page`);
			return yield* (yield* client(host, headersOf({ cookie: name })))("identity.account.profile", undefined);
		}),
		checksCoverage: () => {
			tell("the app checks that an owned model covers every column that refers to a person");
			return inHost(host, reasonOr(data.check, "covered"));
		},
		copyLinkOf: Effect.fnUntraced(function* (name: string) {
			tell(`${name} asks for a copy of what the app holds`);
			return yield* (yield* client(host, headersOf({ cookie: name })))("identity.account.copyLink", undefined);
		}),
		erases: (name: string) => {
			tell(`the app erases what ${name} owns`);
			return inHost(host, reasonOr(data.eraseOwnedRows(idOf(name)), "erased"));
		},
		erasesInFailedTransaction: (name: string) => {
			tell(`the app erases what ${name} owns in a transaction that then fails`);
			return inHost(
				host,
				transact(Effect.andThen(data.eraseOwnedRows(idOf(name)), Effect.fail(new AbandonedDeletion()))).pipe(
					Effect.catchTag("AbandonedDeletion", () => Effect.succeed("rolled back")),
				),
			);
		},
		gainsRepository: (model: keyof typeof ownedModels) => {
			tell(`the app gives ${model} a repository whose model marks its owner`);
			return inHost(host, ownedModels[model]);
		},
		// The phone's browser has no session of the app.
		opensCopyLink: (path: string) => {
			tell("the link opens in a browser without a session");
			return Effect.promise(async (signal) => {
				const response = await fetch(`${host.baseUrl}${path}`, { signal });
				return { answer: response.ok ? "a file" : `HTTP ${response.status}`, text: await response.text() };
			});
		},
		// Whose rows each table holds.
		ownersIn: Effect.fnUntraced(function* (...tables: readonly string[]) {
			const sql = yield* SqlClient.SqlClient;
			const owners = yield* Effect.forEach(tables, (table) => readSql(Owner)`select user_id as owner from ${sql(table)}`);
			return Object.fromEntries(tables.map((table, index) => [table, (owners[index] ?? []).map(({ owner }) => named(owner ?? "nobody")).toSorted()]));
		}),
		scriptHandlesAccount: Effect.fnUntraced(function* (name: string) {
			tell(`a script outside the host erases ${name}'s account and checks the coverage`);
			return {
				check: yield* reasonOr(data.check, "covered"),
				erase: yield* reasonOr(data.eraseOwnedRows(idOf(name)), "erased"),
			};
		}),
	};
}
