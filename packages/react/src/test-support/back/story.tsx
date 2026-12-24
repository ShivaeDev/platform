import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Screens } from "#test/back/Screens.tsx";

// The document moves through its history a moment after it is asked, one step can lead to the next, and nothing says which is the last.
const moved = act(TestClock.withLive(Effect.sleep("50 millis")));

export const backInBrowser = storyKit({
	*create() {
		window.history.replaceState(null, "", "/");
		const { container } = yield* render(<Screens />);
		yield* moved;
		return container;
	},
	inspect: (page) => page.innerHTML,
	name: "going back in the browser",
	stages: [],
	verbs: (page, story) => {
		const driver = screenDriver({ act: reactAct, pending: () => false, root: page, tell: story.tell });
		return {
			click: (name: string) => Effect.andThen(driver.click({ name, role: "button" }), moved),
			follow: (name: string) => Effect.andThen(driver.click({ name, role: "link" }), moved),
			goesBack: () => {
				story.tell("the person goes back");
				return Effect.andThen(
					Effect.sync(() => window.history.back()),
					moved,
				);
			},
			shows: () =>
				Effect.sync(() => [...page.querySelectorAll("h1, [role=dialog]")].map((each) => each.getAttribute("aria-label") ?? each.textContent)),
		};
	},
});
