import { Effect } from "effect";
import { styleBars } from "#client/adapters/phoneCalls.ts";
import { pageTheme } from "#client/pageTheme.ts";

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
