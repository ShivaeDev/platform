import { Effect } from "effect";

const STANDS_FOR = "1 second";

// Looks at the page before the app draws, so it has to run before the start waits for anything. The effect it gives ends once the app has
// drawn something of its own that still stands a second later. An app that fails while it renders leaves nothing.
export const pageBeforeDrawing = Effect.sync(() => {
	const before = new Set(document.body.querySelectorAll("*"));
	return Effect.gen(function* () {
		let stood = false;
		while (true) {
			const stands = Array.from(document.body.querySelectorAll("*")).some((element) => !before.has(element));
			if (stood && stands) {
				return;
			}
			stood = stands;
			yield* Effect.sleep(STANDS_FOR);
		}
	});
});
