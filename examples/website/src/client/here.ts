import * as AsyncResult from "effect/reactivity/AsyncResult";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { people } from "#client/people.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

// Who else is at the wall. The page never waits for it and never says that it is not known.
export function here(board: ContractClient<typeof Board>) {
	return part("Here", {
		queries: () => ({ now: asResult(board.here.query()) }),
		view: (h, { now }) => {
			const known = AsyncResult.getOrElse(now, () => undefined);
			return known !== undefined && people(h, known);
		},
	});
}
