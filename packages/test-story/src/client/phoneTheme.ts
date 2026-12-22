import { Effect } from "effect";
import { DetachedWindowAPI } from "happy-dom";

function phone() {
	const browser: unknown = Reflect.get(window, "happyDOM");
	return browser instanceof DetachedWindowAPI
		? Effect.succeed(browser.settings.device)
		: Effect.die(new Error("The story's document has no phone theme to change"));
}

// The theme of the phone itself, which a page reads through a media query. This document looks at its queries again
// when it changes size, and keeps the styles it computed until something is added to it.
export const phoneTheme = Effect.fnUntraced(function* (theme: "dark" | "light") {
	const device = yield* phone();
	const before = device.prefersColorScheme;
	yield* Effect.addFinalizer(() => Effect.sync(() => Reflect.set(device, "prefersColorScheme", before)));
	device.prefersColorScheme = theme;
	const added = document.createElement("style");
	document.head.append(added);
	added.remove();
	window.dispatchEvent(new Event("resize"));
});
