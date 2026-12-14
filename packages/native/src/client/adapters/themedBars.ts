import { Effect } from "effect";
import { styleBars } from "#client/adapters/phoneCalls.ts";

function pageTheme(): "dark" | "light" {
	return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export const themedBars = Effect.gen(function* () {
	const fork = Effect.runForkWith(yield* Effect.context());
	let shown = pageTheme();
	fork(styleBars(shown));
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			const observer = new MutationObserver(() => {
				const theme = pageTheme();
				if (theme !== shown) {
					shown = theme;
					fork(styleBars(theme));
				}
			});
			observer.observe(document.documentElement, { attributeFilter: ["class"] });
			return observer;
		}),
		(observer) => Effect.sync(() => observer.disconnect()),
	);
});
