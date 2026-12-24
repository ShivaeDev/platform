import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { marketingPages, pricingPageWithLoader, project } from "#test/project.ts";

project.it(
	"vite build writes each marketing page, the page to sign up and an invitation as a page of its own that the browser hydrates, with its title and a picture for shared links, and lists the marketing pages for the server, the service worker and search engines",
	[marketingPages()],
	function* ({ builds, pictureSize, prerendered, prerenderedPaths }) {
		expect(yield* builds()).toBe("built");

		const pages = yield* prerendered();
		const pictures = Object.keys(pages).filter((file) => file.includes("/share-"));
		const icons = Object.keys(pages).filter((file) => file.includes("/icon-"));
		const [manifest = ""] = Object.keys(pages).filter((file) => file.endsWith(".webmanifest"));
		expect(Object.keys(pages)).toStrictEqual([
			"about.html",
			"app.html",
			manifest,
			...icons,
			...pictures,
			"index.html",
			"join/$code.html",
			"manifest.json",
			"robots.txt",
			"sign-up.html",
			"sitemap.xml",
		]);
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
			["the pictures", () => Effect.forEach(pictures, pictureSize), pictures.map(() => ({ height: 630, type: "PNG", width: 1200 }))],
			["one picture for each page", pictures.length, 4],
			[
				"any other page, in a chat",
				pages["app.html"],
				expect.stringMatching(
					/<meta content="Tally" property="og:title"\/><meta content="%PUBLIC_ORIGIN%\/prerendered\/assets\/share-[a-f0-9]{12}\.png" property="og:image"\/>/u,
				),
			],
			[
				"the icons for a home screen",
				() => Effect.forEach(icons, pictureSize),
				[180, 192, 512].map((size) => ({ height: size, type: "PNG", width: size })),
			],
			[
				"every page names them",
				pages["sign-up.html"],
				expect.stringMatching(
					/<link href="\/prerendered\/assets\/icon-180-[a-f0-9]{12}\.png" rel="apple-touch-icon"\/><link href="\/prerendered\/assets\/app-[a-f0-9]{12}\.webmanifest" rel="manifest"\/>/u,
				),
			],
			["the name on the home screen", pages[manifest], expect.stringContaining('"name":"Tally"')],
			["the about page's title", pages["about.html"], expect.stringContaining('<title data-default="Tally">About Tally</title>')],
			[
				"the about page's address and picture",
				pages["about.html"],
				expect.stringMatching(
					/<link href="%PUBLIC_ORIGIN%\/about" rel="canonical"\/>.*<meta content="%PUBLIC_ORIGIN%\/prerendered\/assets\/share-[a-f0-9]{12}\.png" property="og:image"\/>/u,
				),
			],
			["the invitation leads to an account", pages["join/$code.html"], expect.stringContaining("<h1>Create an account</h1>")],
			[
				"the invitation in a search",
				pages["join/$code.html"],
				expect.stringMatching(/<title data-default="Tally">You are invited<\/title>.*<meta content="noindex" name="robots"\/>/u),
			],
			[
				"the pages for search engines",
				pages["sitemap.xml"],
				expect.stringMatching(/<loc>%PUBLIC_ORIGIN%\/<\/loc><\/url>\s*<url><loc>%PUBLIC_ORIGIN%\/about<\/loc><\/url>\s*<\/urlset>/u),
			],
			["where they find that list", pages["robots.txt"], expect.stringContaining("Sitemap: %PUBLIC_ORIGIN%/sitemap.xml")],
			[
				"what kind each page is",
				pages["manifest.json"],
				expect.stringMatching(/"about.html",\s*"kind": "marketing"[\s\S]*"sign-up.html",\s*"kind": "signedOut"/u),
			],
			["the service worker's list", () => prerenderedPaths(), { paths: ["/", "/about"] }],
		]);
	},
);

project.it(
	"an application that designs no picture still gets one, and a picture that cannot be drawn stops the build with the page's address",
	[marketingPages()],
	function* ({ builds, edits, pictureSize, prerendered }) {
		yield* edits("src/client/prerender.ts", "picture: SharePicture, ", "");
		expect(yield* builds()).toBe("built");
		const pictures = Object.keys(yield* prerendered()).filter((file) => file.endsWith(".png"));
		expect(yield* Effect.forEach(pictures, pictureSize)).toContainEqual({ height: 630, type: "PNG", width: 1200 });

		yield* edits("src/client/prerender.ts", "prerenderPages([marketing], {", "prerenderPages([marketing], { picture: () => missing.mark,");
		expect(yield* builds()).toStrictEqual({ failed: expect.stringContaining("the share picture of / could not be drawn: missing is not defined") });
	},
);

project.it("vite build fails with the route and the rule when a marketing page has a loader", [pricingPageWithLoader()], function* ({ builds }) {
	expect(yield* builds()).toStrictEqual({
		failed: expect.stringContaining("the marketing route /pricing has a loader; a marketing page reads no data"),
	});
});

project.it(
	"vite build prerenders nothing for an installed app, whose phone opens index.html, and only the preview and the icons for an application without src/client/prerender.ts",
	[marketingPages()],
	function* ({ builds, prerendered, prerenderedPaths, removes }) {
		yield* outcomes([
			["the installed app's build", () => builds("native"), "built"],
			["its pages", () => prerendered(), {}],
			["its list", () => prerenderedPaths(), "no list"],
		]);

		yield* removes("src/client/prerender.ts");
		yield* outcomes([
			["the build without an entry", () => builds(), "built"],
			["its pages", () => Effect.map(prerendered(), (files) => Object.keys(files).filter((file) => file.endsWith("html"))), ["app.html"]],
			["its list", () => prerenderedPaths(), { paths: [] }],
		]);
	},
);
