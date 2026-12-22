import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { websiteBuild } from "#test/website/build.ts";

const ABOUT =
	'<title>About Notes</title><meta content="Who makes Notes" name="description"/><meta content="About Notes" property="og:title"/><meta content="Who makes Notes" property="og:description"/>';

websiteBuild.it(
	"somebody who shares a marketing page or finds it in a search sees its words, its title and its picture, and never a page of the app",
	[],
	function* ({ theBuild }) {
		expect(yield* theBuild.rendersThePages("/social.png")).toStrictEqual({
			"/": {
				copy: "Notes for everybody Write it down before you forget it. About us",
				head: '<meta content="/social.png" property="og:image"/>',
			},
			"/about": { copy: "About us Home Our figures", head: `${ABOUT}<meta content="/social.png" property="og:image"/>` },
		});
	},
);

websiteBuild.it("a picture on another host stays as written, and an address that leads nowhere stops the build", [], function* ({ theBuild }) {
	expect(yield* theBuild.rendersThePages("https://images.example.com/social.png")).toMatchObject({
		"/": { head: '<meta content="https://images.example.com/social.png" property="og:image"/>' },
	});

	for (const image of ["social.png", "//images.example.com/social.png", "ftp://example.com/social.png"]) {
		expect(yield* theBuild.stopsAtTheImage(image)).toBe(
			`the preview image ${image} is neither a path from the site's root, such as /social.png, nor an http or https address`,
		);
	}
});

websiteBuild.it("a page that needs a server, a person or an address of its own stops the build and is named", [], function* ({ theBuild }) {
	yield* outcomes([
		[
			"a parameter",
			() => theBuild.stopsAt("a page with a parameter"),
			"the marketing route /blog/$slug has a path parameter; a marketing page has one fixed path",
		],
		["a loader", () => theBuild.stopsAt("a page that loads"), "the marketing route /pricing has a loader; a marketing page reads no data"],
		["a guard", () => theBuild.stopsAt("a page with a guard"), "the marketing route /trial has a beforeLoad; a marketing page runs no guard"],
		[
			"members only",
			() => theBuild.stopsAt("a page only for members"),
			"The marketing route /members also declares signedIn or permission; a marketing route is public in both session states.",
		],
		[
			"under the members' layout",
			() => theBuild.stopsAt("a page under the members' layout"),
			"the marketing route /perks sits under a route that requires a signed-in viewer or a permission; a marketing page is public",
		],
		[
			"a read",
			() => theBuild.stopsAt("a page that reads the server"),
			"the marketing page /live reads the server; a marketing page renders at build time, where no server answers",
		],
		["a crash", () => theBuild.stopsAt("a page that crashes"), "the marketing page /press failed to render: The press page is not written yet"],
		[
			"a crashed query",
			() => theBuild.stopsAt("a page whose query crashes"),
			"the marketing page /quotes shows a query that crashed: The quotes are not sorted yet",
		],
		["one address twice", () => theBuild.stopsAt("two pages for one address"), "Two routes serve /notes/{$noteId}; give each path one route."],
		["two layouts", () => theBuild.stopsAt("two layouts for one address"), "Two routes serve /help; give each path one route."],
		["a layout and its index", () => theBuild.writesPagesFor("a layout and its index"), ["/help"]],
	]);
});
