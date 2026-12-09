import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { InteractionPage } from "#test/InteractionPage.tsx";

export const interactionScreen = storyKit({
	clock: "test",
	*create() {
		const view = yield* render(<InteractionPage />);
		return { view };
	},
	inspect: ({ view }) => view.container.innerHTML,
	name: "screen interactions",
	stages: [],
	verbs: ({ view }, story) => {
		const lines: string[] = [];
		const driver = screenDriver({
			act: reactAct,
			root: view.container,
			tell: (line) => {
				lines.push(line);
				story.tell(line);
			},
		});
		const previousRoot = view.container.querySelector("main");
		if (!previousRoot) {
			throw new Error("The interaction screen has no main region.");
		}
		const previous = screenDriver({ act: reactAct, root: previousRoot, tell: story.tell });
		return {
			...driver,
			detachesScreen: () => {
				story.tell("React replaces the screen while a verb still holds its previous scope");
				return view.render(<p>Screen closed</p>);
			},
			narration: () => [...lines],
			previousScreen: previous,
		};
	},
});
