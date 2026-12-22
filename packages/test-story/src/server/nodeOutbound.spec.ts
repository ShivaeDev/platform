import { expect } from "vitest";
import { report } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"fails a Node story that calls a host its kit does not list, even when the application catches the error",
	[],
	function* ({ message, run }) {
		yield* run("unroutedNodeStories");

		expect(yield* message("Contained Node Story: refuses an unrouted provider even when the application catches it")).toBe(
			report(
				"test-story refused an outbound request to unrouted-provider.test",
				"help: Add this hostname to the story kit's outbound map and point it at a fake server. Only loopback requests may run",
				"      without a route.",
			),
		);
	},
);
