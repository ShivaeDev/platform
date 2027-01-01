import { expect } from "vitest";
import { websiteBuild } from "#test/websiteBuild.ts";

websiteBuild.it(
	"the build writes the marketing pages and those for visitors, each with the words that a shared link shows",
	[],
	function* ({ theBuild }) {
		expect(yield* theBuild.writes()).toStrictEqual([
			{ heading: "About us", kind: "marketing", path: "/about", share: { description: "Who we are", title: "Salt & pepper" } },
			{ heading: "Things for everybody", kind: "marketing", path: "/", share: { description: undefined, title: "Things for everybody" } },
			{ heading: "Sign in", kind: "signedOut", path: "/sign-in", share: { description: undefined, title: "Sign in" } },
		]);
	},
);

websiteBuild.it("a marketing page with live parts is written as it looks before they know anything", [], function* ({ theBuild }) {
	expect(yield* theBuild.writesLivelyPage()).toStrictEqual(["Guests", "Come in"]);
});

websiteBuild.it("a marketing page that crashes stops the build and is named", [], function* ({ theBuild }) {
	expect(yield* theBuild.stopsAtAnUnwrittenPage()).toBe("the page /about failed to render: This page is not written yet");
});
