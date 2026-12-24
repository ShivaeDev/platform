import { Effect } from "effect";
import { NativeFailed } from "#client/NativeFailed.ts";

export interface Shared {
	readonly text?: string;
	readonly title?: string;
	readonly url?: string;
}

type OpenSheet = (what: Shared) => Effect.Effect<void, NativeFailed>;

export const NO_SHEET = "The share sheet did not open";

let phoneSheet: OpenSheet | undefined;

// False where neither the phone nor the browser has a share sheet, such as Firefox on a computer and an Android build from before this module.
export function canShare(): boolean {
	return phoneSheet !== undefined || "share" in navigator;
}

function browserSheet(what: Shared) {
	return Effect.tryPromise({ catch: (cause) => new NativeFailed({ cause, message: NO_SHEET }), try: () => navigator.share(what) });
}

// Any screen may run this. A person who closes the sheet without sharing did nothing wrong, so that is no failure.
export function share(what: Shared): Effect.Effect<void, NativeFailed> {
	return Effect.catchIf(
		(phoneSheet ?? browserSheet)(what),
		({ cause }) => cause instanceof DOMException && cause.name === "AbortError",
		() => Effect.void,
	);
}

export function giveSheet(open: OpenSheet) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			phoneSheet = open;
		}),
		() =>
			Effect.sync(() => {
				phoneSheet = undefined;
			}),
	);
}
