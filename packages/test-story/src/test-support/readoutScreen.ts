import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { openPage } from "#test/openPage.ts";
import { READOUTS_PAGE } from "#test/readoutsPage.ts";

export const readoutScreen = storyKit({
	clock: "test",
	create: () => openPage(READOUTS_PAGE),
	inspect: (page) => ({ screen: page.innerHTML }),
	name: "screen readouts",
	stages: [],
	verbs: (root, story) => screenDriver({ root, tell: story.tell }),
});
