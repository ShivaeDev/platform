import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { ReadoutsPage } from "#test/ReadoutsPage.tsx";

export const readoutScreen = storyKit({
	clock: "test",
	*create() {
		const view = yield* render(<ReadoutsPage />);
		return { view };
	},
	inspect: ({ view }) => ({ screen: view.container.innerHTML }),
	name: "screen readouts",
	stages: [],
	verbs: ({ view }, story) =>
		screenDriver({
			act: async (action) => {
				await reactAct(action);
			},
			root: view.container,
			tell: story.tell,
		}),
});
