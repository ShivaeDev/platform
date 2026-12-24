import { Effect } from "effect";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Screens } from "#test/back/Screens.tsx";

export const backInBrowser = storyKit({
	*create() {
		window.history.replaceState(null, "", "/");
		const { container } = yield* render(<Screens />);
		return container;
	},
	inspect: (page) => page.innerHTML,
	name: "going back in the browser",
	stages: [],
	verbs: (page, story) => {
		const driver = screenDriver({ act: reactAct, pending: () => false, root: page, tell: story.tell });
		const settled = Effect.suspend(driver.settle);
		return {
			click: (name: string) => Effect.andThen(driver.click({ name, role: "button" }), settled),
			follow: (name: string) => Effect.andThen(driver.click({ name, role: "link" }), settled),
			goesBack: () => {
				story.tell("the person goes back");
				return Effect.andThen(act(Effect.sync(() => window.history.back())), settled);
			},
			shows: () =>
				Effect.sync(() => [...page.querySelectorAll("h1, [role=dialog]")].map((each) => each.getAttribute("aria-label") ?? each.textContent)),
		};
	},
});
