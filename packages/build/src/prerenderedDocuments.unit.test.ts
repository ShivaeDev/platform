import { Result } from "effect";
import { expect, it } from "vitest";
import { fileOf, manifestOf, prerenderedDocument } from "#prerenderedDocuments.ts";

const TEMPLATE = [
	"<!doctype html>",
	"<html>",
	'<head><title>Tally</title><script type="module" src="/assets/main-abc123.js"></script></head>',
	'<body><div id="root"><div class="boot-outline"><div></div></div></div><footer>kept</footer></body>',
	"</html>",
].join("\n");

it("names / index.html and every other path after itself", () => {
	expect([fileOf("/"), fileOf("/about"), fileOf("/legal/terms")]).toStrictEqual(["index.html", "about.html", "legal/terms.html"]);
});

it("replaces the root element's whole content, nested divs included, marks it prerendered and keeps the hashed script", () => {
	const document = prerenderedDocument(TEMPLATE, { body: "<main><h1>Welcome</h1></main>", head: "", path: "/" });
	expect(document).toStrictEqual(
		Result.succeed({
			file: "index.html",
			html: TEMPLATE.replace(
				'<div id="root"><div class="boot-outline"><div></div></div></div>',
				'<div id="root" data-prerendered><main><h1>Welcome</h1></main></div>',
			),
			path: "/",
		}),
	);
});

it("puts the page's head tags before </head> and drops the template's title when the page names its own", () => {
	const document = prerenderedDocument(TEMPLATE, {
		body: "<h1>About</h1>",
		head: '<title>About Tally</title><meta content="What Tally is for" name="description"/>',
		path: "/about",
	});
	expect(Result.map(document, ({ html }) => html)).toStrictEqual(
		Result.succeed(
			expect.stringContaining(
				'<head><script type="module" src="/assets/main-abc123.js"></script><title>About Tally</title><meta content="What Tally is for" name="description"/></head>',
			),
		),
	);
});

it("keeps the template's title when the page names none", () => {
	const document = prerenderedDocument(TEMPLATE, { body: "", head: '<meta content="x" name="description"/>', path: "/x" });
	expect(Result.map(document, ({ html }) => html)).toStrictEqual(Result.succeed(expect.stringContaining("<title>Tally</title>")));
});

it("refuses a template without a root element and one that never closes it", () => {
	expect(prerenderedDocument("<html><body></body></html>", { body: "", head: "", path: "/" })).toStrictEqual(
		Result.fail('index.html has no <div id="root">; the prerendered pages put their markup in the element the browser hydrates'),
	);
	expect(prerenderedDocument('<body><div id="root"><div></div></body>', { body: "", head: "", path: "/" })).toStrictEqual(
		Result.fail('index.html never closes its <div id="root">'),
	);
});

it("lists each page's path and file in the manifest", () => {
	expect(
		JSON.parse(
			manifestOf([
				{ file: "index.html", html: "", path: "/" },
				{ file: "about.html", html: "", path: "/about" },
			]),
		),
	).toStrictEqual({
		pages: [
			{ file: "index.html", path: "/" },
			{ file: "about.html", path: "/about" },
		],
	});
});
