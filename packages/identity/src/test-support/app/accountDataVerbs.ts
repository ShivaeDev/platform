import { Data, Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { accountData } from "#server/better-auth/accountData.ts";
import type { Callers } from "#test/app/callers.ts";
import type { Host } from "#test/app/host.ts";
import { ownedModels } from "#test/app/ownedModels.ts";

class AbandonedDeletion extends Data.TaggedError("AbandonedDeletion") {}

const Owner = Schema.Struct({ owner: Schema.NullOr(Schema.String) });

// The host collects the models of its repositories, and an application's Layers report them while it starts.
export function inHost<A, E, R>(host: Host, effect: Effect.Effect<A, E, R>) {
	return Effect.provideService(effect, RepositoryModels, host.models);
}

export function accountDataVerbs(host: Host, { account, named }: Callers, tell: (line: string) => void) {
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
		checksCoverage: () => {
			tell("the app checks that an owned model covers every column that refers to a person");
			return inHost(host, reasonOr(data.check, "covered"));
		},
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
		exportOf: (name: string) => {
			tell(`the app exports ${name}'s account`);
			return inHost(host, data.exportAccount(idOf(name)));
		},
		exportsAccount: (name: string) => inHost(host, reasonOr(data.exportAccount(idOf(name)), "exported")),
		gainsRepository: (model: keyof typeof ownedModels) => {
			tell(`the app gives ${model} a repository whose model marks its owner`);
			return inHost(host, ownedModels[model]);
		},
		// Whose rows each table holds.
		ownersIn: Effect.fnUntraced(function* (...tables: readonly string[]) {
			const sql = yield* SqlClient.SqlClient;
			const owners = yield* Effect.forEach(tables, (table) =>
				SqlSchema.findAll({ execute: () => sql`select user_id as owner from ${sql(table)}`, Request: Schema.Void, Result: Owner })(undefined),
			);
			return Object.fromEntries(tables.map((table, index) => [table, (owners[index] ?? []).map(({ owner }) => named(owner ?? "nobody")).toSorted()]));
		}),
		scriptHandlesAccount: Effect.fnUntraced(function* (name: string) {
			tell(`a script outside the host exports and erases ${name}'s account and checks the coverage`);
			return {
				check: yield* reasonOr(data.check, "covered"),
				erase: yield* reasonOr(data.eraseOwnedRows(idOf(name)), "erased"),
				export: yield* reasonOr(data.exportAccount(idOf(name)), "exported"),
			};
		}),
	};
}
