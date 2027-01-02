import { Effect } from "effect";
import { advisoryXactLock } from "@shivaedev/sql/advisoryXactLock.ts";

// Two requests that send the same notification at once would each miss what the other has not committed, and both would stand.
export const inTurn = Effect.fn("Push.inTurn")(function* (owner: string, kind: string, key: string) {
	yield* advisoryXactLock(`push/${JSON.stringify([owner, kind, key])}`);
});
