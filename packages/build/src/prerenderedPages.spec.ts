import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deploymentBuild, marketingApplication, prerenderBuild } from "#test/prerenderBuild.ts";

prerenderBuild.it(
	"vite build writes each marketing page into the built index.html, marked for hydration and naming the same hashed script",
	[marketingApplication("marketing pages")],
	function* ({ builds, prerendered }) {
		expect(yield* builds()).toBe("built");

		const pages = yield* prerendered();
		expect(Object.keys(pages)).toStrictEqual(["about.html", "index.html", "manifest.json"]);
		expect(JSON.parse(pages["manifest.json"] ?? "")).toStrictEqual({
			pages: [
				{ file: "index.html", path: "/" },
				{ file: "about.html", path: "/about" },
			],
		});
		yield* outcomes([
			[
				"the welcome page's root",
				() => Effect.succeed(pages["index.html"]),
				expect.stringMatching(
					/<div id="root" data-prerendered>(?:<!--[^>]*-->)*<main><h1>Welcome to Tally<\/h1><a href="\/about">About Tally<\/a><\/main>(?:<!--[^>]*-->)*<\/div>/u,
				),
			],
			[
				"the welcome page's script",
				() => Effect.succeed(pages["index.html"]),
				expect.stringMatching(/<script type="module" crossorigin src="\/assets\/index-[\w-]+\.js"><\/script>/u),
			],
			["the welcome page keeps the app's title", () => Effect.succeed(pages["index.html"]), expect.stringContaining("<title>Tally</title>")],
			["the about page names its own title", () => Effect.succeed(pages["about.html"]), expect.not.stringContaining("<title>Tally</title>")],
			[
				"the about page's head",
				() => Effect.succeed(pages["about.html"]),
				expect.stringContaining('<title data-default="Tally">About Tally</title><meta content="About Tally" property="og:title"/></head>'),
			],
			["the app's own page", () => Effect.succeed(JSON.stringify(pages)), expect.not.stringContaining("Notes")],
		]);
	},
);

prerenderBuild.it(
	"vite build lists the prerendered pages' paths in dist/prerendered.json, which a service worker can fetch",
	[marketingApplication("marketing pages")],
	function* ({ builds, listedPaths }) {
		yield* outcomes([
			["vite build", () => builds(), "built"],
			["dist/prerendered.json", () => listedPaths(), { paths: ["/", "/about"] }],
		]);
	},
);

prerenderBuild.it(
	"vite build prerenders nothing for an application without src/client/prerender.ts",
	[marketingApplication("marketing pages and no prerender entry")],
	function* ({ builds, listedPaths, prerendered }) {
		yield* outcomes([
			["vite build", () => builds(), "built"],
			["dist/prerendered", () => prerendered(), {}],
			["dist/prerendered.json", () => listedPaths(), "no list"],
		]);
	},
);

prerenderBuild.it(
	"the build of an installed app prerenders nothing, because the phone opens its bundled index.html",
	[marketingApplication("marketing pages")],
	function* ({ builds, listedPaths, prerendered }) {
		expect(yield* builds("native")).toBe("built");

		yield* outcomes([
			["dist/prerendered", () => Effect.map(prerendered(), Object.keys), []],
			["dist/prerendered.json", () => listedPaths(), "no list"],
		]);
	},
);

prerenderBuild.it(
	"vite build fails with the route and the rule when a marketing page has a loader",
	[marketingApplication("a pricing page with a loader")],
	function* ({ builds }) {
		expect(yield* builds()).toStrictEqual({
			failed: expect.stringContaining("the marketing route /pricing has a loader; a marketing page reads no data"),
		});
	},
);

prerenderBuild.it(
	"a deployment's build addresses a page's preview image path under the origin of PUBLIC_URL",
	[deploymentBuild("https://example.com/app")],
	function* ({ prerendered, writesAboutPageWithImage }) {
		expect(yield* writesAboutPageWithImage()).toBe("written");

		const pages = yield* prerendered();
		expect(pages["about.html"]).toContain('<meta content="https://example.com/social.png" property="og:image"/>');
	},
);

prerenderBuild.it(
	"a deployment's build without PUBLIC_URL refuses a page that names its preview image by a path",
	[deploymentBuild(undefined)],
	function* ({ writesAboutPageWithImage }) {
		expect(yield* writesAboutPageWithImage()).toBe(
			"refused: src/client/prerender.ts names a preview image by its path, which the build addresses from PUBLIC_URL; set PUBLIC_URL to the app's URL",
		);
	},
);

prerenderBuild.it(
	"vite build writes the preview image prerenderPages names as its address under the development origin a test process gives PUBLIC_URL",
	[marketingApplication("marketing pages and a preview image")],
	function* ({ builds, prerendered }) {
		expect(yield* builds()).toBe("built");

		const pages = yield* prerendered();
		expect(pages["index.html"]).toContain('<meta content="http://127.0.0.1:5173/social.png" property="og:image"/>');
	},
);
