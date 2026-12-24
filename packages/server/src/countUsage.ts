import { DateTime, Effect, Queue } from "effect";
import { Identity } from "@shivaedev/identity/identity.ts";
import { WaitingUses } from "#WaitingUses.ts";

// The admin area shows the name as it is written here, so it says what is counted, with the unit when there is one.
export const countUsage = Effect.fn("Usage.countUsage")(function* (name: string, amount: number) {
	const { id: personId } = yield* Identity;
	const waiting = yield* WaitingUses;
	if (waiting !== undefined) {
		yield* Queue.offer(waiting, { amount, at: yield* DateTime.now, kind: "number", name, personId });
	}
});
