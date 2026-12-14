import { Effect } from "effect";

const SETTLED = ["animationend", "transitionend"] as const;

// Tells of every change that may open or close a dialog or turn the theme. A dialog that fades out is only gone when the fade has ended.
export function watchPage(changed: () => void) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			const observer = new MutationObserver(changed);
			observer.observe(document.documentElement, { attributes: true, childList: true, subtree: true });
			for (const event of SETTLED) {
				document.addEventListener(event, changed);
			}
			return observer;
		}),
		(observer) =>
			Effect.sync(() => {
				observer.disconnect();
				for (const event of SETTLED) {
					document.removeEventListener(event, changed);
				}
			}),
	);
}
