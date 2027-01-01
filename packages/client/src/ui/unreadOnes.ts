import { Effect } from "effect";
import type { Sending } from "#ui/Sending.ts";

// What stands below a control and could still go with it before anybody has read it.
export function unreadOnes() {
	const kept = new Set<Sending>();
	return {
		add: (sending: Sending, tells: Effect.Effect<void>) => {
			kept.add(sending);
			return Effect.suspend(() => (kept.delete(sending) ? tells : Effect.void));
		},
		forget: (which: (sending: Sending) => boolean) => {
			for (const sending of [...kept].filter(which)) {
				kept.delete(sending);
			}
		},
	};
}
