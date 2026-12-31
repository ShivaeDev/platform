import { Layer } from "effect";
import { BrowserHost } from "effect/ui/html";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { personVerbs } from "#test/personVerbs.ts";
import { Import, SubmitPage } from "#test/SubmitPage.ts";

export const submitStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		// A form that nobody holds back loads the page again. jsdom cannot, so it is counted here.
		const loads = { count: 0 };
		root.ownerDocument.addEventListener("submit", (event) => {
			loads.count += event.defaultPrevented ? 0 : 1;
		});
		yield* Layer.build(Layer.provide(BrowserHost.mount(SubmitPage, {}, root), Import.layer));
		yield* painted;
		return { loads, root };
	},
	inspect: ({ root }) => pageState(root),
	name: "submit page",
	stages: [],
	verbs: ({ loads, root }, { tell }) => ({ ...personVerbs(root, tell), isLoadedAgain: () => loads.count > 0 }),
});
