import { DateTime, Effect, Layer, Queue } from "effect";
import { PhoneCount } from "@shivaedev/contract/PhoneCount.ts";
import { WaitingUses } from "#WaitingUses.ts";

// Anybody can ask as a phone does, so one start of the host takes only so many names. A host starts again with every new page.
const NAMES = 100;

export const phoneCounts = Layer.effect(
	PhoneCount,
	Effect.gen(function* () {
		const waiting = yield* WaitingUses;
		const names = new Set<string>();
		return Effect.fn("Usage.countPhone")(function* (name: string) {
			if (waiting !== undefined && (names.has(name) || names.size < NAMES)) {
				names.add(name);
				yield* Queue.offer(waiting, { amount: 1, at: yield* DateTime.now, kind: "phone", name, personId: "" });
			}
		});
	}),
);
