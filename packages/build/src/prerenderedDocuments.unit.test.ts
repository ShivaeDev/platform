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

it("puts the page's head tags before </head> and drops the template's title, which the page's own records as its default", () => {
	const document = prerenderedDocument(TEMPLATE, {
		body: "<h1>About</h1>",
		head: '<title>About Tally</title><meta content="What Tally is for" name="description"/>',
		path: "/about",
	});
	expect(Result.map(document, ({ html }) => html)).toStrictEqual(
		Result.succeed(
			expect.stringContaining(
				'<head><script type="module" src="/assets/main-abc123.js"></script><title data-default="Tally">About Tally</title><meta data-default="" content="What Tally is for" name="description"/></head>',
			),
		),
	);
});

it("replaces the template's description with the page's own, which records the template's as its default", () => {
	const template = TEMPLATE.replace("<title>Tally</title>", `<title>Tally</title><meta name='description' content='Count "anything"'>`);
	const document = prerenderedDocument(template, { body: "", head: '<meta content="What Tally is for" name="description"/>', path: "/about" });
	expect(Result.map(document, ({ html }) => html)).toStrictEqual(
		Result.succeed(
			expect.stringContaining(
				'<head><title>Tally</title><script type="module" src="/assets/main-abc123.js"></script><meta data-default="Count &quot;anything&quot;" content="What Tally is for" name="description"/></head>',
			),
		),
	);
});

it("keeps a page title's dollar signs as written", () => {
	const document = prerenderedDocument(TEMPLATE.replace("<title>Tally</title>", "<title>$1 Example</title>"), {
		body: "",
		head: "<title>Pricing from $&amp; $1</title>",
		path: "/pricing",
	});
	expect(Result.map(document, ({ html }) => html)).toStrictEqual(
		Result.succeed(expect.stringContaining('<title data-default="$1 Example">Pricing from $&amp; $1</title></head>')),
	);
});

it("looks for the template's title only in its head, not in the root's markup", () => {
	const template = TEMPLATE.replace("<title>Tally</title>", "").replace(
		'<div class="boot-outline">',
		'<div class="boot-outline"><svg><title>Logo</title></svg>',
	);
	const document = prerenderedDocument(template, { body: "<h1>About</h1>", head: "<title>About Tally</title>", path: "/about" });
	expect(Result.map(document, ({ html }) => html)).toStrictEqual(
		Result.succeed(expect.stringContaining('<title data-default="">About Tally</title></head>')),
	);
});

it("keeps the template's title when the page names none", () => {
	const document = prerenderedDocument(TEMPLATE, { body: "", head: '<meta content="x" name="description"/>', path: "/x" });
	expect(Result.map(document, ({ html }) => html)).toStrictEqual(Result.succeed(expect.stringContaining("<title>Tally</title>")));
});

it("refuses a template without a root element, one that never closes it and one without a head before it", () => {
	expect(prerenderedDocument("<html><body></body></html>", { body: "", head: "", path: "/" })).toStrictEqual(
		Result.fail('index.html has no <div id="root">; the prerendered pages put their markup in the element the browser hydrates'),
	);
	expect(prerenderedDocument('<body><div id="root"><div></div></body>', { body: "", head: "", path: "/" })).toStrictEqual(
		Result.fail('index.html never closes its <div id="root">'),
	);
	expect(prerenderedDocument('<body><div id="root"></div></body>', { body: "", head: "", path: "/" })).toStrictEqual(
		Result.fail("index.html has no </head> before its root element; the prerendered pages put their title and meta tags there"),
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
