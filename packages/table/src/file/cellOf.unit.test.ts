import { expect, it } from "vitest";
import { cellOf } from "#file/cellOf.ts";

function inFile(...words: readonly string[]) {
	return words.map((each) => cellOf(each, 0).replace(/<[^>]*>/gu, ""));
}

it("a name that is a formula is none in the file, nor after somebody saves it as a CSV", () => {
	const formulas = [
		"=1+1",
		" =A1",
		"+HYPERLINK(A1)",
		"-2+3+cmd|' /C calc'!A0",
		"@SUM (A1)",
		"＝1+1",
		"+1\n+WEBSERVICE(A1)",
		"\u0001=1+1",
		"-Other!A1",
	];
	expect(inFile(...formulas).map((text) => text[0])).toStrictEqual(formulas.map(() => "'"));
});

it("a phone number, a number with its unit, a nickname and a note stay as they are", () => {
	const words = ["+44 (0) 170 1234", "+4917012345", "-3", "-3 °C", "@ada!", "- bring cake!", "Ada (=)"];
	expect(inFile(...words)).toStrictEqual(words);
});
