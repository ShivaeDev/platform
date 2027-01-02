import { expect, it } from "vitest";
import { wrapText } from "#client/wrapText.ts";

it("breaks a text between words, and a word that is longer than a line inside it", () => {
	expect(wrapText("hello from a garden in Lisbon")).toStrictEqual(["hello from a garden in", "Lisbon"]);
	expect(wrapText(`so ${"w".repeat(30)} long`)).toStrictEqual(["so", "w".repeat(24), "wwwwww long"]);
});
