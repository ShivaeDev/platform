import { Effect } from "effect";

export function recordHeadings(container: HTMLElement, headings: string[]) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			function record() {
				const shown = container.querySelector("h1")?.textContent ?? "no heading";
				if (headings.at(-1) !== shown) {
					headings.push(shown);
				}
			}
			record();
			const observer = new MutationObserver(record);
			observer.observe(container, { characterData: true, childList: true, subtree: true });
			return observer;
		}),
		(observer) => Effect.sync(() => observer.disconnect()),
	);
}
