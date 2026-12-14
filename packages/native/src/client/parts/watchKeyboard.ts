import { Effect } from "effect";
import { PhonePlugins } from "#client/PhonePlugins.ts";

// In CSS pixels. A keyboard is higher than this even on a phone that lies on its side, and the row of suggestions above a real one is not.
const LOWEST_KEYBOARD = 120;

function typing(): boolean {
	const { activeElement } = document;
	return activeElement instanceof HTMLElement && (activeElement.isContentEditable || activeElement.matches("input, textarea"));
}

// Android makes the page shorter by the keyboard, which lifts the phone's bar onto it, and says nothing else about it to the page. An
// iPhone's keyboard covers the bar, so there it never counts as open.
export const watchKeyboard = Effect.fnUntraced(function* (changed: () => void) {
	const { platform } = yield* PhonePlugins;
	if (platform.getPlatform() === "ios") {
		return () => false;
	}
	let full = { height: window.innerHeight, width: window.innerWidth };
	let open = false;
	function resized() {
		const { innerHeight: height, innerWidth: width } = window;
		if (!typing()) {
			full = { height, width };
		} else if (width !== full.width) {
			full = { height: open ? height + LOWEST_KEYBOARD : height, width };
		}
		open = full.height - height >= LOWEST_KEYBOARD;
		changed();
	}
	yield* Effect.acquireRelease(
		Effect.sync(() => window.addEventListener("resize", resized)),
		() => Effect.sync(() => window.removeEventListener("resize", resized)),
	);
	return () => open;
});
