import { expect } from "vitest";
import { websiteBuild } from "#test/websiteBuild.ts";

websiteBuild.it(
	"the build writes the marketing pages and those for visitors, each with the words that a shared link shows",
	[],
	function* ({ theBuild }) {
		expect(yield* theBuild.writes()).toStrictEqual([
			{ heading: "About us", kind: "marketing", path: "/about", share: { description: "Who we are", title: "Salt & pepper" } },
			{ heading: "Things for everybody", kind: "marketing", path: "/", share: { description: undefined, title: "What do we watch tonight?" } },
			{
				heading: undefined,
				kind: "invitation",
				path: "/join/:code",
				share: { description: "Open the link to join.", title: "You are invited" },
			},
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

websiteBuild.it("a link says the words of its preview, and one with a code in it opens the app", [], function* ({ theBuild }) {
	expect(yield* theBuild.previews()).toStrictEqual([
		{ body: true, kind: "marketing", path: "/", tags: ['<meta content="What do we watch tonight?" property="og:title"/>'] },
		{
			body: false,
			kind: "invitation",
			path: "/join/:code",
			tags: ['<meta content="You are invited" property="og:title"/>', '<meta content="Open the link to join." property="og:description"/>'],
		},
	]);
});

websiteBuild.it("the app draws the picture of each link with its own look", [], function* ({ theBuild }) {
	const picture = {
		key: null,
		props: {
			children: [
				{ key: null, props: { children: [{ key: null, props: { children: [], r: "9" }, type: "circle" }], viewBox: "0 0 24 24" }, type: "svg" },
				{ key: null, props: { alt: "", children: [], src: "/mark.png" }, type: "img" },
				{ key: null, props: { children: ["Salt & pepper"] }, type: "b" },
				"Who we are",
			],
			className: "size-full",
			style: { backgroundColor: "teal", backgroundImage: "url(data:image/png;base64,AA==)" },
		},
		type: "div",
	};
	expect(yield* theBuild.drawsPicture()).toMatchObject({ props: { children: [picture] } });
});
