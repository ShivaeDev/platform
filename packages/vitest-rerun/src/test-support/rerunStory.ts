import { NodeServices } from "@effect/platform-node";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { createApp, runCi, runRerun } from "#test/app.ts";
import { readouts } from "#test/readouts.ts";

export const rerunStory = storyKit({
	create: () => createApp,
	inspect: ({ runs }) => runs.map((run) => run.output),
	layer: NodeServices.layer,
	name: "vitest rerun",
	stages: ["configuration", "tests"],
	verbs: (app, story) => ({
		...readouts(app),
		ciRuns: (testArguments: string) => {
			story.tell(`the app's CI runs quality ci --coverage, and its test script is vitest-rerun ${testArguments}`);
			return runCi(app, testArguments);
		},
		runs: (...args: string[]) => {
			story.tell(["vitest-rerun runs", ...args].join(" "));
			return runRerun(app, args);
		},
	}),
});
