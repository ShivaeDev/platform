import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { Body, Step } from "#test/body.ts";
import { PotStorage } from "#test/diary/PotStorage.ts";
import { Pots } from "#test/diary/Pots.ts";
import { Plates } from "#test/diary/plates/service.ts";
import { PotLifecycle } from "#test/diary/pot-lifecycle/service.ts";
import { onPostgres } from "#test/engines.ts";
import { endingOf } from "#test/outcome.ts";
import { Rejected } from "#test/transactionEngine.ts";
import { uniqueTable } from "#test/writeTables.ts";
import { transact } from "#transact.ts";

const sharedRepositoryEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const tableName = uniqueTable("shared_pots");
	const initialized: object[] = [];
	const live = Layer.merge(Plates.layer, PotLifecycle.layer).pipe(
		Layer.provideMerge(Pots.layer),
		Layer.provide(Layer.succeed(PotStorage, { initialized, tableName })),
	);
	const context = yield* Layer.build(live);
	return {
		initialized,
		lifecycle: Context.get(context, PotLifecycle),
		plates: Context.get(context, Plates),
		pots: Context.get(context, Pots),
		sql,
		tableName,
	};
});

export const sharedRepositories = storyKit({
	...onPostgres,
	create: sharedRepositoryEngine,
	name: "two services sharing a PostgreSQL repository",
	stages: ["rows"],
	verbs: ({ initialized, lifecycle, plates, sql, tableName }, story) => ({
		addPortion: (amount: number) => {
			story.tell(`plates adds a portion of ${amount} to pot 1`);
			return plates.addPortion(1, amount);
		},
		inTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				story.tell("a transaction begins");
				return endingOf(transact(Effect.gen(body)));
			}),
		loadPot: () => plates.loadPot(1),
		rejects: () =>
			Effect.suspend(() => {
				story.tell("the body rejects its work");
				return Effect.fail(new Rejected({ message: "rejected" }));
			}),
		repositoryBuilds: () => Effect.sync(() => initialized.length),
		settlePot: () => {
			story.tell("the pot lifecycle settles pot 1 by replaying its pending portions");
			return lifecycle.settlePot(1);
		},
		storedPot: () => sql`select amount, pending from ${sql(tableName)} where id = 1`,
	}),
});

export function potStored() {
	return sharedRepositories.trait("rows", "pot 1 holds 10 settled and 2 pending", ({ pots }) =>
		pots.rows.insertVoid({ amount: 10, id: 1, pending: 2 }),
	);
}
