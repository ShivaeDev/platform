import { Effect } from "effect";
import { HtmlFiles } from "effect/ui/html";
import { readCsv } from "#ui/sheet/readCsv.ts";
import { readWorkbook } from "#ui/sheet/readWorkbook.ts";
import { Unreadable } from "#ui/sheet/Unreadable.ts";

const LARGEST_FILE = 10 * 1024 * 1024;

function starts(bytes: Uint8Array, ...signs: readonly number[]) {
	return signs.every((sign, place) => bytes[place] === sign);
}

export const readSheet = Effect.fnUntraced(function* (file: File) {
	if (file.size > LARGEST_FILE) {
		return yield* new Unreadable({
			message: "This file is too large. At most 10 MB can come in at once. If your list is short, copy it into a new file.",
		});
	}
	const bytes = yield* Effect.mapError(
		HtmlFiles.readAsBytes(file),
		() => new Unreadable({ message: "This file can't be opened. Choose it once more." }),
	);
	if (starts(bytes, 0xd0, 0xcf, 0x11, 0xe0)) {
		return yield* new Unreadable({
			message: "This is an old Excel file, or one with a password. Save it as .xlsx without a password and choose that.",
		});
	}
	const isArchive = starts(bytes, 0x50, 0x4b, 0x03, 0x04);
	// A photo or a PDF: a CSV is text and has none of these signs, unless it is UTF-16, which starts with a mark.
	if (!(isArchive || starts(bytes, 0xff, 0xfe) || starts(bytes, 0xfe, 0xff)) && (starts(bytes, 0x25, 0x50, 0x44, 0x46) || bytes.includes(0))) {
		return yield* new Unreadable({ message: "This is no Excel or CSV file. Save your list as .xlsx and choose that." });
	}
	// Much software that says it exports to Excel writes a web page and calls it .xls.
	if (new TextDecoder().decode(bytes.subarray(0, 64)).trimStart().startsWith("<")) {
		return yield* new Unreadable({
			message: "This file is a web page with the name of a table. Open it in Excel, save it as .xlsx and choose that.",
		});
	}
	const sheets = yield* isArchive ? readWorkbook(bytes) : readCsv(bytes);
	return sheets.some(({ lines }) => lines.length > 0) ? sheets : yield* new Unreadable({ message: "This file is empty." });
});
