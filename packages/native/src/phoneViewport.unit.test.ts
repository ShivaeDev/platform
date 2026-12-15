import { expect, it } from "vitest";
import { phoneViewport } from "#phoneViewport.ts";

const FIXED = "initial-scale=1, minimum-scale=1, maximum-scale=1";

it.each([
	[
		"separators of every kind",
		"width = device-width; initial-scale=2 minimum-scale=2,viewport-fit = cover",
		`width=device-width, viewport-fit=cover, ${FIXED}`,
	],
	["capital letters", "Maximum-Scale=5, viewport-fit=cover", `viewport-fit=cover, ${FIXED}`],
	["the same scale twice", "maximum-scale=1, viewport-fit=cover, maximum-scale=5", `viewport-fit=cover, ${FIXED}`],
	[
		"settings of other kinds",
		"viewport-fit=cover, interactive-widget=resizes-content, user-scalable=yes",
		`viewport-fit=cover, interactive-widget=resizes-content, user-scalable=yes, ${FIXED}`,
	],
])("the phone's viewport has the one scale for a page with %s", (_, own, fixed) => {
	expect(phoneViewport(`<meta name="viewport" content="${own}">`)).toBe(`<meta name="viewport" content="${fixed}">`);
});

it.each([
	["<META content='viewport-fit=cover' name='viewport' />", `<META content="viewport-fit=cover, ${FIXED}" name='viewport' />`],
	[
		"<meta\n\tname=viewport\n\tdata-content=a content=viewport-fit=cover>",
		`<meta\n\tname=viewport\n\tdata-content=a content="viewport-fit=cover, ${FIXED}">`,
	],
	['<meta content="viewport-fit=cover"name="viewport">', `<meta content="viewport-fit=cover, ${FIXED}"name="viewport">`],
	['<meta name="viewport"content="viewport-fit=cover">', `<meta name="viewport"content="viewport-fit=cover, ${FIXED}">`],
])("%j is a viewport however it is written", (written, fixed) => {
	expect(phoneViewport(written)).toBe(fixed);
});

it("every viewport of the page gets the one scale, and nothing else changes", () => {
	const page = '<meta name="description" content="maximum-scale=5"><meta name="viewport" content="viewport-fit=cover">';

	expect(phoneViewport(`${page}<meta name="viewport" content="width=device-width">`)).toBe(
		`<meta name="description" content="maximum-scale=5"><meta name="viewport" content="viewport-fit=cover, ${FIXED}"><meta name="viewport" content="width=device-width, ${FIXED}">`,
	);
});
