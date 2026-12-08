import { Effect } from "effect";
import { type Body, effectOf } from "#test/body.ts";
import { captureVerbs } from "#test/captureVerbs.ts";
import { databaseActions } from "#test/databaseActions.ts";
import type { Engine } from "#test/engine.ts";
import { observationVerbs } from "#test/observationVerbs.ts";
import { orderVerbs } from "#test/orderVerbs.ts";

export type Place = "outside any transaction" | "in a transaction";

export function verbs(engine: Engine, tell: (line: string) => void) {
	const { database } = databaseActions(engine, tell);
	const main = database("main");
	function inPlace<A, E, R>(place: Place, body: Body<A, E, R>) {
		return place === "outside any transaction" ? Effect.asVoid(effectOf(body)) : main.inTransaction(body);
	}

	return {
		...main,
		...captureVerbs(engine, tell),
		...orderVerbs(engine, tell),
		...observationVerbs(engine),
		database,
		inPlace,
	};
}
