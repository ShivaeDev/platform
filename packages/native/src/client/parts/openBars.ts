import { Effect } from "effect";
import { pageBar } from "#client/parts/pageBar.ts";

const DRAWN = "phoneTabs";

// The bar of the screen that is open. The looks of kit hide the page's own for as long as the phone draws it.
export const openBars = Effect.gen(function* () {
	const { dataset } = document.documentElement;
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			dataset[DRAWN] = "";
		}),
		() => Effect.sync(() => void delete dataset[DRAWN]),
	);
	return pageBar();
});
