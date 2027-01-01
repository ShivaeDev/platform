import { Effect } from "effect";

// A page draws one heading in its `main` once it has its answers. A page that only leads on to this address has one too, and it does not count.
export function pageDrawn(address: string) {
	return Effect.callback<void>((resume) => {
		const root = document.getElementById("root") ?? document.body;
		let earlier: Element | null = null;
		function looks() {
			const heading = root.querySelector("main h1");
			if (location.pathname + location.search !== address) {
				earlier = heading;
			} else if (heading !== null && heading !== earlier) {
				observer.disconnect();
				resume(Effect.void);
			}
		}
		const observer = new MutationObserver(looks);
		observer.observe(root, { childList: true, subtree: true });
		looks();
		return Effect.sync(() => observer.disconnect());
	});
}
