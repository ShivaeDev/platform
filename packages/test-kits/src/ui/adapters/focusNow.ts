import { Effect } from "effect";

// What has the focus once the page has drawn, by its name or else by its text. The focus of what is gone finds its new place with that frame.
export const focusNow = Effect.callback<string | null | undefined>((resume) => {
	requestAnimationFrame(() => {
		const { activeElement } = document;
		resume(Effect.succeed(activeElement === document.body ? "nothing" : (activeElement?.getAttribute("aria-label") ?? activeElement?.textContent)));
	});
});
