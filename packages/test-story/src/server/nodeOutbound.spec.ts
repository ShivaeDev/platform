import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { report } from "#test/failureReport.ts";
import { composedNetwork } from "#test/outboundNetwork.ts";
import { storyRunner } from "#test/storyRunner.ts";

const REFUSED = report(
	"test-story refused an outbound request to api.github.com",
	"help: Add this hostname to the story kit's outbound map and point it at a fake server. Only loopback requests may run",
	"      without a route.",
);

storyRunner.it(
	"fails a Node story that calls a host its kit does not list, even when the application handles the error",
	[],
	function* ({ message, run }) {
		yield* run("unroutedNodeStories");

		yield* outcomes([
			["an unlisted host", () => message("Contained Node Story: handles an unrouted provider request"), REFUSED],
			[
				"after another registration that allows the network",
				() => message("Contained Node Story: handles an unrouted provider after a passthrough registration"),
				REFUSED,
			],
		]);
	},
);

composedNetwork.it("reaches the network when a kit it extends asks for it", [], function* ({ requestsProvider }) {
	expect(yield* requestsProvider()).toBe("the fake server answered GET /user");
});
