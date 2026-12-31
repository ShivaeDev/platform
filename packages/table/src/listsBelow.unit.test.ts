import { expect, it } from "vitest";
import { listsBelow } from "#listsBelow.ts";

function widthFor(...columns: readonly string[]) {
	const cells = columns.map((text) => ({ content: text, text, value: text }));
	const read = columns.map((key) => ({ key, look: {}, name: "", read: () => ({ content: key, text: key, value: key }) }));
	return listsBelow(read, [{ cells, key: "row", row: {} }], false);
}

it("a table needs more room for longer words, twice as much for Japanese ones, and none beyond where they wrap", () => {
	expect(widthFor("Rope", "Harbour")).toBe("table-needs-16");
	expect(widthFor("The very old rope", "The old harbour")).toBe("table-needs-20");
	expect(widthFor("東京都渋谷区神南一丁目", "山田太郎さん佐藤花子です")).toBe("table-needs-22");
	expect(widthFor("word ".repeat(9), "word ".repeat(9))).toBe(widthFor("word ".repeat(90), "word ".repeat(90)));
});

it("a long name beside two short figures stays a table on a phone, where 22rem fit", () => {
	expect(widthFor("src/client/pull-requests", "Uncovered", "Coverage")).toBe("table-needs-22");
});
