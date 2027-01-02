import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { effectUiPages, marketingPages, pricingPageWithLoader, project } from "#test/project.ts";

const SHARE_PICTURE = "%PUBLIC_ORIGIN%/prerendered/assets/share-[hash].png";

project.it(
	"vite build writes each marketing page, the page to sign up and an invitation as a page of its own that the browser hydrates, with its title, its styles and a picture for shared links, and lists the marketing pages for the server, the service worker and search engines",
	[marketingPages],
	function* ({ builds, generatedFile, pageKinds, pagesForSearchEngines, pictureSize, prerendered, prerenderedPage, prerenderedPaths }) {
		expect(yield* builds()).toBe("built");

		const files = Object.keys(yield* prerendered());
		const pictures = files.filter((file) => file.includes("/share-"));
		const icons = files.filter((file) => file.includes("/icon-"));
		const manifests = files.filter((file) => file.endsWith(".webmanifest"));
		const others = ["about.html", "app.html", "index.html", "join/$code.html", "manifest.json", "robots.txt", "sign-up.html", "sitemap.xml"];
		yield* outcomes([
			["the files beside the pictures", files.filter((file) => !file.startsWith("assets/")), others],
			[
				"the welcome page",
				() => prerenderedPage("index.html"),
				{
					links: expect.not.objectContaining({ stylesheet: expect.anything() }),
					loadsTheApp: true,
					root: '<main><h1>Welcome to Tally</h1><a href="/about">About Tally</a></main>',
					styles: ["h1 { color: teal }"],
					title: "Tally",
				},
			],
			[
				"the about page",
				() => prerenderedPage("about.html"),
				{
					links: { canonical: "%PUBLIC_ORIGIN%/about" },
					shared: { "og:image": SHARE_PICTURE },
					title: "About Tally",
					titleOfOtherPages: "Tally",
				},
			],
			[
				"the invitation, which leads to an account",
				() => prerenderedPage("join/$code.html"),
				{ named: { robots: "noindex" }, root: "<h1>Create an account</h1>", title: "You are invited", titleOfOtherPages: "Tally" },
			],
			["any other page, in a chat", () => prerenderedPage("app.html"), { shared: { "og:image": SHARE_PICTURE, "og:title": "Tally" }, styles: [] }],
			[
				"a page on the home screen",
				() => prerenderedPage("sign-up.html"),
				{ links: { "apple-touch-icon": "/prerendered/assets/icon-180-[hash].png", "manifest": "/prerendered/assets/app-[hash].webmanifest" } },
			],
			[
				"its name there",
				() => Effect.forEach(manifests, (file) => generatedFile(`dist/prerendered/${file}`)),
				[expect.stringContaining('"name":"Tally"')],
			],
			["its icons there", () => Effect.forEach(icons, pictureSize), [180, 192, 512].map((size) => ({ height: size, type: "PNG", width: size }))],
			[
				"a picture for each page",
				() => Effect.forEach(pictures, pictureSize),
				Array.from({ length: 4 }, () => ({ height: 630, type: "PNG", width: 1200 })),
			],
			["the pages for search engines", () => pagesForSearchEngines(), ["%PUBLIC_ORIGIN%/", "%PUBLIC_ORIGIN%/about"]],
			[
				"where they find that list",
				() => generatedFile("dist/prerendered/robots.txt"),
				expect.stringContaining("Sitemap: %PUBLIC_ORIGIN%/sitemap.xml"),
			],
			[
				"what kind each page is",
				() => pageKinds(),
				{ "about.html": "marketing", "app.html": "app", "index.html": "marketing", "join/$code.html": "invitation", "sign-up.html": "signedOut" },
			],
			["the service worker's list", () => prerenderedPaths(), { paths: ["/", "/about"] }],
		]);
	},
);

project.it(
	"an application that designs no picture still gets one, and a picture that cannot be drawn stops the build with the page's address",
	[marketingPages],
	function* ({ builds, edits, pictureSize, prerendered }) {
		yield* edits("src/client/prerender.ts", "picture: SharePicture, ", "");
		expect(yield* builds()).toBe("built");
		const pictures = Object.keys(yield* prerendered()).filter((file) => file.endsWith(".png"));
		expect(yield* Effect.forEach(pictures, pictureSize)).toContainEqual({ height: 630, type: "PNG", width: 1200 });

		yield* edits("src/client/prerender.ts", "prerenderPages([marketing], {", "prerenderPages([marketing], { picture: () => missing.mark,");
		expect(yield* builds()).toStrictEqual({ failed: expect.stringContaining("the share picture of / could not be drawn: missing is not defined") });
	},
);

project.it(
	"the picture that an application brings is the one of its first page",
	[marketingPages],
	function* ({ builds, copies, pictureSize, prerendered, prerenderedPage }) {
		expect(yield* builds()).toBe("built");
		const icon = Object.keys(yield* prerendered()).find((file) => file.includes("icon-512"));
		yield* copies(`dist/prerendered/${icon}`, "public/share.png");
		expect(yield* builds()).toBe("built");

		const pictures = Object.keys(yield* prerendered()).filter((file) => file.includes("/share-"));
		const { shared } = yield* prerenderedPage("index.html");
		yield* outcomes([
			[
				"a picture of the page in the build",
				() => Effect.forEach(pictures, pictureSize),
				expect.arrayContaining([{ height: 512, type: "PNG", width: 512 }]),
			],
			["the picture that a chat shows", shared["og:image"], SHARE_PICTURE],
		]);
	},
);

project.it("vite build fails with the route and the rule when a marketing page has a loader", [pricingPageWithLoader], function* ({ builds }) {
	expect(yield* builds()).toStrictEqual({
		failed: expect.stringContaining("the marketing route /pricing has a loader; a marketing page reads no data"),
	});
});

project.it(
	"vite build prerenders nothing for an installed app, whose phone opens index.html, and only the preview and the icons for an application without src/client/prerender.ts",
	[marketingPages],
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

project.it("a picture that Effect UI cannot draw stops the build with the page's address", [effectUiPages], function* ({ builds, edits }) {
	yield* edits("src/client/prerender.ts", "h.div(title)", "h.div(missing.mark)");

	expect(yield* builds()).toStrictEqual({ failed: expect.stringMatching(/the share picture of \/\S* could not be drawn: missing is not defined/u) });
});

project.it("two pages at one address stop the build, which names both", [effectUiPages], function* ({ builds, edits }) {
	yield* edits("src/client/app.ts", 'Route.make("/about")', 'Route.make("/")');
	yield* edits("src/client/app.ts", 'page("/about"', 'page("/"');

	expect(yield* builds()).toStrictEqual({ failed: expect.stringContaining("AboutPage and WelcomePage are both at / for the same readers.") });
});
