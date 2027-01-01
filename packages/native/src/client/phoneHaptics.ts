import { Effect } from "effect";

interface PhoneHaptics {
	readonly tap: () => void;
	readonly vibrate: (milliseconds: number) => void;
}

let given: PhoneHaptics | undefined;

// Only an installed app with the haptics part has them.
export function phoneHaptics(): PhoneHaptics | undefined {
	return given;
}

export function giveHaptics(haptics: PhoneHaptics) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			given = haptics;
		}),
		() =>
			Effect.sync(() => {
				given = undefined;
			}),
	);
}
