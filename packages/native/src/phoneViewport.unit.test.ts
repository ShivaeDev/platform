import { expect, it } from "vitest";
import { phoneViewport } from "#phoneViewport.ts";

const FIXED = "initial-scale=1, minimum-scale=1, maximum-scale=1";

it("a page keeps its settings of other kinds", () => {
	const own = "viewport-fit=cover, interactive-widget=resizes-content, user-scalable=yes";

	expect(phoneViewport(`<meta name="viewport" content="${own}, maximum-scale=5">`)).toBe(`<meta name="viewport" content="${own}, ${FIXED}">`);
});

it("every viewport of the page gets the one scale, and nothing else changes", () => {
	const page = '<meta name="description" content="maximum-scale=5"><meta name="viewport" content="viewport-fit=cover">';

	expect(phoneViewport(`${page}<meta name="viewport" content="width=device-width">`)).toBe(
		`<meta name="description" content="maximum-scale=5"><meta name="viewport" content="viewport-fit=cover, ${FIXED}"><meta name="viewport" content="width=device-width, ${FIXED}">`,
	);
});
