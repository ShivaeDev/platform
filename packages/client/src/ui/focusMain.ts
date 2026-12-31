import { Effect } from "effect";

// The app draws the page's `main`, so there is no ref to it.
export const focusMain = Effect.sync(() => {
	const main = document.querySelector("main");
	main?.setAttribute("tabindex", "-1");
	main?.focus();
});
