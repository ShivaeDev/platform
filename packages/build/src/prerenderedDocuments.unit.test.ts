import { Result } from "effect";
import { expect, it } from "vitest";
import { prerenderedDocument } from "#prerenderedDocuments.ts";

const TITLE = "<title>Tally</title>";
const SCRIPT = '<script type="module" src="/assets/main-abc123.js"></script>';
const ROOT = '<div id="root"><div class="boot-outline"><div></div></div></div>';

function written({ body = "", head = "", path = "/about", root = ROOT, template = TITLE }) {
	return prerenderedDocument(`<html><head>${template}${SCRIPT}</head><body>${root}<footer>kept</footer></body></html>`, { body, head, path });
}

function document({ file = "about.html", head = `${TITLE}${SCRIPT}`, path = "/about", root = "" }) {
	return Result.succeed({
		file,
		html: `<html><head>${head}</head><body><div id="root" data-prerendered>${root}</div><footer>kept</footer></body></html>`,
		path,
	});
}

it.each([
	["/ is written to index.html", written({ path: "/" }), document({ file: "index.html", path: "/" })],
	["a nested path keeps its folder", written({ path: "/legal/terms" }), document({ file: "legal/terms.html", path: "/legal/terms" })],
	[
		"the page's markup takes the place of the root's whole content, nested divs included",
		written({ body: "<main><h1>Welcome</h1></main>" }),
		document({ root: "<main><h1>Welcome</h1></main>" }),
	],
	[
		"the page's title and description take the place of the template's and record them as their defaults",
		written({
			head: '<title>About Tally</title><meta content="What Tally is for" name="description"/>',
			template: `${TITLE}<meta name='description' content='Count "anything"'>`,
		}),
		document({
			head: `${SCRIPT}<title data-default="Tally">About Tally</title><meta data-default="Count &quot;anything&quot;" content="What Tally is for" name="description"/>`,
		}),
	],
	[
		"a page without a title keeps the template's, and its description has an empty default when the template has none",
		written({ head: '<meta content="x" name="description"/>' }),
		document({ head: `${TITLE}${SCRIPT}<meta data-default="" content="x" name="description"/>` }),
	],
	[
		"dollar signs in a title stay as written",
		written({ head: "<title>Pricing from $&amp; $1</title>", template: "<title>$1 Example</title>" }),
		document({ head: `${SCRIPT}<title data-default="$1 Example">Pricing from $&amp; $1</title>` }),
	],
	[
		"a title inside the root's markup is not the template's title",
		written({ head: "<title>About Tally</title>", root: '<div id="root"><svg><title>Logo</title></svg></div>', template: "" }),
		document({ head: `${SCRIPT}<title data-default="">About Tally</title>` }),
	],
])("%s", (_rule, actual, expected) => {
	expect(actual).toStrictEqual(expected);
});

function refusal(template: string) {
	return prerenderedDocument(template, { body: "", head: "", path: "/" });
}

it("refuses a template that gives a page no place for its markup or its head", () => {
	expect([
		refusal("<html><body></body></html>"),
		refusal('<body><div id="root"><div></div></body>'),
		refusal('<body><div id="root"></div></body>'),
	]).toStrictEqual([
		Result.fail('index.html has no <div id="root">; the prerendered pages put their markup in the element the browser hydrates'),
		Result.fail('index.html never closes its <div id="root">'),
		Result.fail("index.html has no </head> before its root element; the prerendered pages put their title and meta tags there"),
	]);
});
