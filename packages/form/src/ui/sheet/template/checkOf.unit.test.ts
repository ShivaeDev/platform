import { expect, it } from "vitest";
import { checkOf } from "#ui/sheet/template/checkOf.ts";

it("a list of a hundred columns has a formula that Excel still opens", () => {
	const rule = { hint: "", isNeeded: true, name: "Name", shown: 9, test: undefined, words: Array.from({ length: 9999 }, String), wrong: "" };
	expect(
		checkOf(
			Array.from({ length: 100 }, () => rule),
			3,
		).length,
	).toBeLessThan(8192);
});
