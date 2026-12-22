import { expect } from "vitest";
import { report } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"fails a story that fetches an outside host without a fake, even when the application catches the error",
	[],
	function* ({ message, run }) {
		yield* run("unroutedNodeStories");

		expect(yield* message("App Without Fakes Story: calls a provider without a fake")).toBe(
			report(
				"This story fetched https://api.example.com.",
				"help: Give the story a fake for it: start a fakeHttpService in the kit's create and pass its url to routeOutbound for",
				'      "api.example.com".',
			),
		);
	},
);
