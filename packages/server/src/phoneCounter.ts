import { DateTime, Effect, Queue } from "effect";
import { WaitingUses } from "#WaitingUses.ts";

// Anybody can ask as a phone does, so one start of the host takes only so many names. A host starts again with every new page.
const NAMES = 100;

// A route has no Identity and no queue of its own while it answers, so it takes this when it is built.
export const phoneCounter = Effect.gen(function* () {
	const waiting = yield* WaitingUses;
	const names = new Set<string>();
	return Effect.fn("Usage.countPhone")(function* (name: string) {
		if (waiting !== undefined && (names.has(name) || names.size < NAMES)) {
			names.add(name);
			yield* Queue.offer(waiting, { amount: 1, at: yield* DateTime.now, kind: "phone", name, personId: "" });
		}
	});
});
