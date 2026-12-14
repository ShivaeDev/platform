import { Effect } from "effect";
import { type PageLook, showAround } from "#client/adapters/phoneCalls.ts";
import { pageBackground } from "#client/pageBackground.ts";
import { pageTheme } from "#client/pageTheme.ts";
import type { NativeApp } from "#NativeApp.ts";

function pageLook({ background }: NativeApp): PageLook {
	return { background: pageBackground(background), dark: pageTheme() === "dark" };
}

// The area around the page follows what the page shows, whatever changes it: an attribute of <html> or <body>, the phone's own theme through
// a media query, or the end of a transition between two colors.
export const themedBars = Effect.fn("Native.themedBars")(function* (app: NativeApp) {
	const fork = Effect.runForkWith(yield* Effect.context());
	let shown = pageLook(app);
	fork(showAround(shown));
	function follow() {
		const look = pageLook(app);
		if (look.background !== shown.background || look.dark !== shown.dark) {
			shown = look;
			fork(showAround(look));
		}
	}
	function followTransition({ target }: Event) {
		if (target === document.documentElement || target === document.body) {
			follow();
		}
	}
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			const observer = new MutationObserver(follow);
			observer.observe(document.documentElement, { attributes: true });
			observer.observe(document.body, { attributes: true });
			const phoneTheme = window.matchMedia("(prefers-color-scheme: dark)");
			phoneTheme.addEventListener("change", follow);
			document.addEventListener("transitionend", followTransition);
			return () => {
				observer.disconnect();
				phoneTheme.removeEventListener("change", follow);
				document.removeEventListener("transitionend", followTransition);
			};
		}),
		(stop) => Effect.sync(stop),
	);
});
