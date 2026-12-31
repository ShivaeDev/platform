import { computeAccessibleName } from "dom-accessibility-api";
import { Effect, Function, Layer } from "effect";
import { BrowserHost } from "effect/ui/html";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ListPage } from "#test/ListPage.ts";

export const listStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(BrowserHost.mount(ListPage, {}, root));
		return root;
	},
	inspect: pageState,
	name: "list page",
	stages: [],
	verbs: (root, { tell }) => {
		const screen = screenDriver({ pending: Function.constFalse, root, tell });
		const presses = Effect.fn("ListPage.presses")(function* (name: string) {
			yield* screen.click({ name, role: "button" });
			yield* screen.settle();
		});
		return {
			...screen,
			focused: () => (document.activeElement === null ? "" : computeAccessibleName(document.activeElement)),
			presses,
		};
	},
});
