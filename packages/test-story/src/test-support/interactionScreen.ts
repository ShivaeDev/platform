import { Effect } from "effect";
import { pageState } from "#server/pageState.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { interactionPage } from "#test/interactionPage.ts";
import { partOf } from "#test/openPage.ts";

export const interactionScreen = storyKit({
	clock: "test",
	*create() {
		const page = yield* interactionPage;
		const events: string[] = [];
		for (const type of ["focusin", "input", "change"]) {
			page.addEventListener(type, () => events.push(type));
		}
		return { events, page };
	},
	inspect: ({ page }) => page.innerHTML,
	name: "screen interactions",
	stages: [],
	verbs: ({ events, page }, story) => {
		const lines: string[] = [];
		const driver = screenDriver({
			root: page,
			tell: (line) => {
				lines.push(line);
				story.tell(line);
			},
		});
		return {
			...driver,
			detachesScreen: () =>
				Effect.sync(() => {
					story.tell("the page replaces its screen while a verb still holds its previous scope");
					page.innerHTML = "<p>Screen closed</p>";
				}),
			fieldEvents: () => events.splice(0),
			narration: () => [...lines],
			previousScreen: screenDriver({ root: partOf(page, "main"), tell: story.tell }),
			stateInFailures: () => pageState(page),
		};
	},
});
