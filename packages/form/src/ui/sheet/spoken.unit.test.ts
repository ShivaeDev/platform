import { expect, it } from "vitest";
import { repairsIn, spokenLines } from "#ui/sheet/spoken.ts";

function fault(line: number, cell: string, column = "Role") {
	return { cell, column, line, words: "Write one of Coach, Member" };
}

it("says neighbouring lines as one run", () => {
	expect(spokenLines([5])).toBe("line 5");
	expect(spokenLines([2, 3, 4, 7, 8])).toBe("lines 2 to 4, 7 and 8");
	expect(spokenLines(Array.from({ length: 120 }, (_, at) => 2 * at + 2))).toMatch(/, 98, 100 and 70 more$/u);
});

it("tells one repair once for all lines that need it", () => {
	expect(repairsIn([fault(2, "Trainer"), fault(3, "Trainer"), fault(4, "Trainer"), fault(9, "")])).toStrictEqual([
		{ column: "Role", where: "“Trainer” in lines 2 to 4, empty in line 9", words: "Write one of Coach, Member" },
	]);
});

it("names only the lines once every cell is wrong in its own way", () => {
	expect(repairsIn(Array.from({ length: 6 }, (_, at) => fault(at + 2, `Word ${at}`)))[0]?.where).toBe("In lines 2 to 7");
});
