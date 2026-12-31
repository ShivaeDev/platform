import { expect, it } from "vitest";
import { piecesOf } from "#text/piecesOf.ts";

it.each([
	["paragraphs", ["One.\n\n", "Two."]],
	["a list with empty lines, and what follows it", ["- one\n\n- two\n\n  more\n\n", "Out."]],
	["code with empty lines", ["Look:\n```\na\n\nb\n```\n\n", "Done."]],
	["code that is not closed yet", ["```\na\n\nb"]],
	["bold words at the start are no list", ["One.\n\n", "**Two**"]],
	["a comment across empty lines", ["One.\n\n", "<!-- a\n\nb -->\n\nTwo."]],
])("Markdown is cut only where nothing goes on: %s", (_what, pieces) => {
	expect(piecesOf(pieces.join(""))).toStrictEqual(pieces);
});
