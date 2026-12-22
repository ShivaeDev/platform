import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { outboundKit } from "#test/outbound.ts";
import { storyRunner } from "#test/storyRunner.ts";

const ROUTED_STORY = [
	"around reached the fake server at /original",
	"create reached the fake server at /original",
	"trait reached the fake server at /original",
	"after hook reached the fake server at /original",
	"body reached the fake server at /original",
	"create finalizer reached the fake server at /original",
	"after the story reached the real server at /original",
];

outboundKit.it(
	"sends each request for a listed host to its fake server unchanged and leaves other hosts alone",
	[],
	function* ({ localhost, reaches, sends }) {
		yield* outcomes([
			[
				"a POST with a query, a header and a body",
				() =>
					sends("https://github.com/login/oauth/access_token?client_id=story", {
						body: "code=story-code",
						headers: { "x-story": "token" },
						method: "POST",
					}),
				{ body: "code=story-code", header: "token", method: "POST", name: "fake", path: "/login/oauth/access_token?client_id=story" },
			],
			["another listed host", () => reaches("https://api.github.com/user"), "the fake server at /user"],
			["a host that is not listed", () => reaches(localhost("/other")), "the real server at /other"],
		]);
	},
);

storyRunner.it("routes every hook of a story and restores the network after it, even when the story fails", [], function* ({ lifetime, run }) {
	yield* run("outboundStories");

	expect(yield* lifetime()).toStrictEqual([...ROUTED_STORY, ...ROUTED_STORY]);
});
