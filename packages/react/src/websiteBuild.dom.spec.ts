// @vitest-environment node
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { websiteBuild } from "#test/website/build.ts";
import { SharePicture } from "#test/website/pages.tsx";

const ABOUT =
	'<title>About Notes</title><meta content="Who makes Notes" name="description"/><meta content="About Notes" property="og:title"/><meta content="Who makes Notes" property="og:description"/>';

websiteBuild.it(
	"somebody who shares a marketing page or finds it in a search sees its words and its title, and never a page of the app",
	[],
	function* ({ theBuild }) {
		expect(yield* theBuild.rendersThePages()).toStrictEqual({
			"/": {
				copy: "Notes for everybody Write it down before you forget it. About us",
				head: "",
				share: { description: undefined, picture: SharePicture, title: undefined },
			},
			"/about": {
				copy: "About us Home Our figures",
				head: ABOUT,
				share: { description: "Who makes Notes", picture: SharePicture, title: "About Notes" },
			},
		});
	},
);

websiteBuild.it(
	"a shared page can say other words than its title or bring its own picture, and an invitation says only that it is one",
	[],
	function* ({ theBuild }) {
		yield* outcomes([
			[
				"own words and an own picture",
				() => theBuild.sharesThePages("a page with its own words and picture"),
				{ "/prices": { share: { title: "Free for a year" } }, "/team": { share: undefined } },
			],
			[
				"an invitation to an app where a visitor can sign up",
				() => theBuild.sharesThePages("an invitation and the pages for visitors"),
				{
					"/join/$code": { copy: "Sign up", head: expect.stringContaining("You are invited") },
					"/recover": { copy: "Sign up" },
					"/sign-up": { copy: "Sign up", head: expect.stringContaining("<title>Join us</title>") },
				},
			],
			[
				"an invitation",
				() => theBuild.sharesThePages("an invitation"),
				{
					"/join/$code": {
						copy: "the app itself",
						head: '<title>You are invited</title><meta content="You are invited" property="og:title"/>',
						share: { title: "You are invited" },
					},
				},
			],
			[
				"an invitation that shows its code",
				() => theBuild.stopsAt("an invitation that shows its code"),
				"the head of the invitation /join/$code reads the address or data; everybody with the link sees its preview, so return fixed words",
			],
		]);
	},
);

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
		["a crash", () => theBuild.stopsAt("a page that crashes"), "the page /press failed to render: The press page is not written yet"],
		[
			"an address only a browser knows",
			() => theBuild.stopsAt("a page whose address needs a browser"),
			"the page /sign-up failed to load: window is not defined",
		],
		[
			"a crashed query",
			() => theBuild.stopsAt("a page whose query crashes"),
			"the page /quotes shows a query that crashed: The quotes are not sorted yet",
		],
		["one address twice", () => theBuild.stopsAt("two pages for one address"), "Two routes serve /notes/{$noteId}; give each path one route."],
		["two layouts", () => theBuild.stopsAt("two layouts for one address"), "Two routes serve /help; give each path one route."],
		["a layout and its index", () => theBuild.writesPagesFor("a layout and its index"), ["/help"]],
	]);
});
