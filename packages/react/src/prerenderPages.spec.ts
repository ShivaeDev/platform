import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appWith, prerenders, previewImageNamed } from "#test/prerender/story.ts";

prerenders.it(
	"the build renders each marketing page's copy into its markup and leaves the app's own pages out",
	[appWith("a welcome page, an about page and signed-in app pages")],
	function* ({ bodyText, paths, prerender }) {
		yield* prerender();

		yield* outcomes([
			["rendered pages", () => paths(), ["/", "/about"]],
			["welcome page", () => bodyText("/"), "Welcome to Tally Count anything, together. About Tally"],
			["about page", () => bodyText("/about"), "About Tally Back to the welcome page"],
		]);
	},
);

prerenders.it(
	"a marketing page's head option becomes its document title and meta tags, and its title and description its Open Graph title and description",
	[appWith("a welcome page, an about page and signed-in app pages")],
	function* ({ head, prerender }) {
		yield* prerender();

		yield* outcomes([
			[
				"about page head",
				() => head("/about"),
				'<title>About Tally</title><meta content="What Tally is for" name="description"/><meta content="About Tally" property="og:title"/><meta content="What Tally is for" property="og:description"/>',
			],
			["welcome page head", () => head("/"), ""],
		]);
	},
);

prerenders.it(
	"the app's preview image becomes every page's og:image, by the path the build addresses under PUBLIC_URL",
	[appWith("a welcome page, an about page and signed-in app pages"), previewImageNamed("/social.png")],
	function* ({ head, prerender }) {
		yield* prerender();

		yield* outcomes([
			["welcome page head", () => head("/"), '<meta content="/social.png" property="og:image"/>'],
			["about page head", () => head("/about"), expect.stringContaining('<meta content="/social.png" property="og:image"/>')],
		]);
	},
);

prerenders.it(
	"an https preview image becomes every page's og:image as written",
	[appWith("a welcome page, an about page and signed-in app pages"), previewImageNamed("https://images.example.com/social.png")],
	function* ({ head, prerender }) {
		yield* prerender();

		expect(yield* head("/")).toBe('<meta content="https://images.example.com/social.png" property="og:image"/>');
	},
);

for (const image of ["social.png", "//images.example.com/social.png", "ftp://example.com/social.png"]) {
	prerenders.it(
		`the build refuses ${image} as the preview image, which is neither a path from the site's root nor an http address`,
		[appWith("a welcome page, an about page and signed-in app pages"), previewImageNamed(image)],
		function* ({ prerender }) {
			expect(yield* prerender()).toBe(
				`refused: the preview image ${image} is neither a path from the site's root, such as /social.png, nor an http or https address`,
			);
		},
	);
}

prerenders.it("an app with no marketing pages renders none", [appWith("no marketing pages")], function* ({ paths, prerender }) {
	yield* prerender();

	expect(yield* paths()).toStrictEqual([]);
});

const REFUSED = [
	["a blog post page with a path parameter", "the marketing route /blog/$slug has a path parameter; a marketing page has one fixed path"],
	["a pricing page with a loader", "the marketing route /pricing has a loader; a marketing page reads no data"],
	[
		"a members page that requires a signed-in viewer",
		"The marketing route /members also declares signedIn or permission; a marketing route is public in both session states.",
	],
	[
		"a perks page under a route that requires a signed-in viewer",
		"the marketing route /perks sits under a route that requires a signed-in viewer or a permission; a marketing page is public",
	],
	[
		"a page that reads the count from the server",
		"the marketing page /live reads the server; a marketing page renders at build time, where no server answers",
	],
	["a press page that throws while it renders", "the marketing page /press failed to render: The press page is not written yet"],
	["a quotes page whose query crashes", "the marketing page /quotes shows a query that crashed: The quotes are not sorted yet"],
] as const;

for (const [app, refusal] of REFUSED) {
	prerenders.it(`the build refuses ${app}, naming the route`, [appWith(app)], function* ({ prerender }) {
		expect(yield* prerender()).toBe(`refused: ${refusal}`);
	});
}
