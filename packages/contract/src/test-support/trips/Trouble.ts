import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";

export interface TroubleState {
	kind: "a crash" | "an overloaded database" | "none";
}

export class Trouble extends Context.Service<Trouble, TroubleState>()("@shivaedev/contract/test/trips/Trouble") {}

export const trouble = Effect.gen(function* () {
	const { kind } = yield* Trouble;
	if (kind === "a crash") {
		return yield* Effect.die(new Error("disk /var/trips is full"));
	}
	if (kind === "an overloaded database") {
		const sql = yield* SqlClient.SqlClient;
		yield* sql.withTransaction(Effect.andThen(sql`set local statement_timeout = 1`, sql`select pg_sleep(5)`));
	}
});

export function troubleLayer(state: TroubleState) {
	return Layer.succeed(Trouble, state);
}
