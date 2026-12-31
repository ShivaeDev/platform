import { Effect } from "effect";

// For a moment in the middle of work, when nothing has settled yet.
export function untilShown(selector: string) {
	return Effect.callback<void>((resume) => {
		const changes = new MutationObserver(look);
		function look() {
			if (document.querySelector(selector) !== null) {
				changes.disconnect();
				resume(Effect.void);
			}
		}
		changes.observe(document.body, { attributes: true, childList: true, subtree: true });
		look();
		return Effect.sync(() => changes.disconnect());
	});
}
