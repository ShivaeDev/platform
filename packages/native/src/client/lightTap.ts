import { Effect } from "effect";

let give: (() => void) | undefined;

// Any screen may call this, because only an installed app with the haptics part gives the tap.
export function lightTap(): void {
	give?.();
}

export function giveTaps(tap: () => void) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			give = tap;
		}),
		() =>
			Effect.sync(() => {
				give = undefined;
			}),
	);
}
