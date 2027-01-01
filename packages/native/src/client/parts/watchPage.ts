import { Effect } from "effect";

const ALSO = ["animationend", "resize", "transitionend"] as const;

// Tells of every change that may open or close a dialog, turn the theme or change a tab. A dialog that fades out is only gone when the fade has
// ended, and a window that gets wider may hide the page's bar without a change in the page.
export function watchPage(changed: () => void) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			const observer = new MutationObserver(changed);
			observer.observe(document.documentElement, { attributes: true, characterData: true, childList: true, subtree: true });
			for (const event of ALSO) {
				window.addEventListener(event, changed);
			}
			return observer;
		}),
		(observer) =>
			Effect.sync(() => {
				observer.disconnect();
				for (const event of ALSO) {
					window.removeEventListener(event, changed);
				}
			}),
	);
}
