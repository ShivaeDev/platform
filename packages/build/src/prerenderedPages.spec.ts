import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { marketingPages, pricingPageWithLoader, project } from "#test/project.ts";

project.it(
	"vite build writes each marketing page as a page of its own that the browser hydrates, with its title and preview image, and lists the pages for the server and the service worker",
	[marketingPages("https://example.com/app")],
	function* ({ builds, prerendered, prerenderedPaths }) {
		expect(yield* builds()).toBe("built");

		const pages = yield* prerendered();
		expect(Object.keys(pages)).toStrictEqual(["about.html", "index.html", "manifest.json"]);
		yield* outcomes([
			[
				"the welcome page's root",
				pages["index.html"],
				expect.stringMatching(
					/<div id="root" data-prerendered>(?:<!--[^>]*-->)*<main><h1>Welcome to Tally<\/h1><a href="\/about">About Tally<\/a><\/main>(?:<!--[^>]*-->)*<\/div>/u,
				),
			],
			[
				"the welcome page's script",
				pages["index.html"],
				expect.stringMatching(/<script type="module" crossorigin src="\/assets\/index-[\w-]+\.js">/u),
			],
			["the welcome page's title", pages["index.html"], expect.stringContaining("<title>Tally</title>")],
			[
				"the welcome page's image",
				pages["index.html"],
				expect.stringContaining('<meta content="https://example.com/social.png" property="og:image"/>'),
			],
			["the about page's title", pages["about.html"], expect.stringContaining('<title data-default="Tally">About Tally</title>')],
			["the manifest", pages["manifest.json"], expect.stringContaining('"about.html"')],
			["the service worker's list", () => prerenderedPaths(), { paths: ["/", "/about"] }],
		]);
	},
);

project.it(
	"a second vite build in the same process addresses the preview image from the PUBLIC_URL of that moment",
	[marketingPages("https://example.com/app")],
	function* ({ builds, movesTo, prerendered }) {
		yield* builds();
		yield* movesTo("https://moved.example");
		yield* builds();

		expect((yield* prerendered())["index.html"]).toContain('<meta content="https://moved.example/social.png" property="og:image"/>');
	},
);

project.it("vite build fails with the route and the rule when a marketing page has a loader", [pricingPageWithLoader()], function* ({ builds }) {
	expect(yield* builds()).toStrictEqual({
		failed: expect.stringContaining("the marketing route /pricing has a loader; a marketing page reads no data"),
	});
});

project.it(
	"vite build prerenders nothing for an installed app, whose phone opens index.html, nor for an application without src/client/prerender.ts",
	[marketingPages("https://example.com/app")],
	function* ({ builds, prerendered, prerenderedPaths, removes }) {
		yield* outcomes([
			["the installed app's build", () => builds("native"), "built"],
			["its pages", () => prerendered(), {}],
			["its list", () => prerenderedPaths(), "no list"],
		]);

		yield* removes("src/client/prerender.ts");
		yield* outcomes([
			["the build without an entry", () => builds(), "built"],
			["its pages", () => prerendered(), {}],
			["its list", () => prerenderedPaths(), "no list"],
		]);
	},
);

project.it("a deployment without PUBLIC_URL refuses a page only when it names its preview image by a path", [], function* ({ deploymentWritesPage }) {
	yield* outcomes([
		["no image", () => deploymentWritesPage(), "written"],
		["an image with its whole address", () => deploymentWritesPage("https://images.example.com/social.png"), "written"],
		[
			"an image by its path",
			() => deploymentWritesPage("/social.png"),
			"refused: src/client/prerender.ts names a preview image by its path, which the build addresses from PUBLIC_URL; set PUBLIC_URL to the app's URL",
		],
	]);
});
