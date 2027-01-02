import { Option } from "effect";
import { Xml } from "effect/encoding";
import type { Cell } from "#ui/sheet/Cell.ts";
import type { Format } from "#ui/sheet/workbook/formatOf.ts";
import { numberCell } from "#ui/sheet/workbook/numberCell.ts";
import { all, unescaped, wordsOf } from "#ui/sheet/workbook/parsed.ts";

// What all sheets of a file share, and its cells name by a number.
export interface Shared {
	readonly formats: readonly Format[];
	readonly from1904: boolean;
	readonly strings: readonly string[];
}

export function formulaIn(cell: Xml.Element) {
	return Xml.children(cell, "{*}f").map(Xml.text);
}

function sharedString(value: string, { strings }: Shared): Cell {
	return value === "" ? "" : (strings[Number(value)] ?? { shown: value, value: null, wrong: "This file lost what stands here. Write it again" });
}

export function cellOf(cell: Xml.Element, shared: Shared): Cell {
	const { s: style = "0", t: type = "n" } = cell.attributes;
	const value = all(Option.some(cell), "v").map(Xml.text).join("");
	// A program that writes files doesn't calculate, and only Excel knows what the formula gives.
	if (value === "" && type !== "str" && formulaIn(cell).length > 0) {
		return { shown: "", value: null, wrong: "Here is a formula without its result. Open the file in Excel, save it and choose it again" };
	}
	switch (type) {
		case "b":
			return value === "1";
		case "d":
			return value.replace(/T00:00(?::00(?:\.0+)?)?Z?$/u, "");
		case "e":
			return { shown: value, value: null, wrong: "Excel could not work this out" };
		case "inlineStr":
			return all(Option.some(cell), "is").map(wordsOf).join("");
		case "n":
			return value === "" ? "" : numberCell(Number(value), shared.formats[Number(style)] ?? { is: "number" }, shared.from1904);
		case "s":
			return sharedString(value, shared);
		default:
			return unescaped(value);
	}
}
