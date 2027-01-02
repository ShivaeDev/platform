import { Effect, Option, Result } from "effect";
import type { Sheet } from "#ui/sheet/Line.ts";
import type { Shared } from "#ui/sheet/workbook/cellOf.ts";
import { formatOf } from "#ui/sheet/workbook/formatOf.ts";
import { type Filled, linesOf } from "#ui/sheet/workbook/linesOf.ts";
import { all, broken, type Part, parsed, wordsOf } from "#ui/sheet/workbook/parsed.ts";
import { spread } from "#ui/sheet/workbook/spread.ts";
import { unpacked } from "#ui/sheet/workbook/unpacked.ts";

function formatsIn(styles: Part) {
	const codes = new Map(all(styles, "numFmts", "numFmt").map(({ attributes }) => [Number(attributes.numFmtId), attributes.formatCode]));
	return all(styles, "cellXfs", "xf").map(({ attributes }) => {
		const id = Number(attributes.numFmtId ?? 0);
		return formatOf(id, codes.get(id));
	});
}

// The name and the part of each sheet that a person sees. A hidden one and a page that is only a chart hold nothing that somebody means.
function sheetsIn(book: Part, rels: Part) {
	const links = new Map(all(rels, "Relationship").map(({ attributes }) => [attributes.Id, attributes.Target]));
	return all(book, "sheets", "sheet").flatMap(({ attributes }) => {
		const id = Object.entries(attributes).find(([name]) => name.endsWith(":id"))?.[1];
		const link = links.get(id) ?? "";
		const isSeen = (attributes.state ?? "visible") === "visible" && !link.includes("chartsheets/");
		return isSeen ? [{ name: attributes.name ?? "", path: link.startsWith("/") ? link.slice(1) : `xl/${link}` }] : [];
	});
}

export const readWorkbook = Effect.fnUntraced(function* (bytes: Uint8Array) {
	const parts = yield* Effect.mapError(unpacked(bytes), (error) => (error._tag === "Unreadable" ? error : broken));
	const book = yield* parsed(parts.get("xl/workbook.xml"));
	const shared: Shared = {
		formats: formatsIn(yield* parsed(parts.get("xl/styles.xml"))),
		from1904: all(book, "workbookPr").some(({ attributes }) => attributes.date1904 === "1" || attributes.date1904 === "true"),
		strings: all(yield* parsed(parts.get("xl/sharedStrings.xml")), "si").map(wordsOf),
	};
	const filled: Filled = { letters: 0, places: 0 };
	const sheets: Sheet[] = [];
	for (const { name, path } of sheetsIn(book, yield* parsed(parts.get("xl/_rels/workbook.xml.rels")))) {
		const sheet = yield* parsed(parts.get(path));
		// Two sheets never share a part, and a file that says so could have one read a thousand times.
		parts.delete(path);
		if (Option.isNone(sheet)) {
			return yield* broken;
		}
		const lines = yield* Effect.fromResult(Result.flatMap(linesOf(sheet, shared, filled), (each) => spread(each, sheet, filled)));
		sheets.push({ isText: false, lines, name, unsure: [] });
	}
	return sheets.length === 0 ? yield* broken : sheets;
});
