import { Effect } from "effect";

export function inHead(html: string) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			document.head.insertAdjacentHTML("beforeend", html);
			return document.head.lastElementChild;
		}),
		(added) => Effect.sync(() => added?.remove()),
	);
}
