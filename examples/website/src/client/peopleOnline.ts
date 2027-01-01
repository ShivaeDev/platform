import * as AsyncResult from "effect/reactivity/AsyncResult";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { creatureStack } from "#client/creatureStack.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

// Who has the page open, in its top bar. It shows nothing while the answer loads or when it fails, because the page works without it.
export function peopleOnline(board: ContractClient<typeof Board>) {
	return part("PeopleOnline", {
		queries: () => ({ result: asResult(board.peopleOnline.query()) }),
		view: (h, { result }) => {
			const people = AsyncResult.getOrElse(result, () => undefined);
			return people !== undefined && creatureStack(h, people);
		},
	});
}
