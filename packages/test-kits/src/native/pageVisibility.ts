import { Effect } from "effect";

// The WebView hides the page while the app is in the background, and tells the page before the phone suspends it.
export const pageVisibility = Effect.gen(function* () {
	function set(state: DocumentVisibilityState) {
		Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
	}
	yield* Effect.addFinalizer(() => Effect.sync(() => Reflect.deleteProperty(document, "visibilityState")));
	return {
		hides: () => {
			set("hidden");
			document.dispatchEvent(new Event("visibilitychange"));
		},
		shows: () => set("visible"),
	};
});
