import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { marketingApplication, prerenderBuild } from "#test/prerenderBuild.ts";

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
			["the about page's head", () => Effect.succeed(pages["about.html"]), expect.stringContaining("<title>About Tally</title></head>")],
			["the app's own page", () => Effect.succeed(JSON.stringify(pages)), expect.not.stringContaining("Notes")],
		]);
	},
);

prerenderBuild.it(
	"vite build prerenders nothing for an application without src/client/prerender.ts",
	[marketingApplication("marketing pages and no prerender entry")],
	function* ({ builds, prerendered }) {
		yield* outcomes([
			["vite build", () => builds(), "built"],
			["dist/prerendered", () => prerendered(), {}],
		]);
	},
);

prerenderBuild.it(
	"the build of an installed app prerenders nothing, because the phone opens its bundled index.html",
	[marketingApplication("marketing pages")],
	function* ({ builds, prerendered }) {
		expect(yield* builds("native")).toBe("built");

		const pages = yield* prerendered();
		expect(Object.keys(pages)).toStrictEqual([]);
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
