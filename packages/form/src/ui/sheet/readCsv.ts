import { Effect, Result, Stream } from "effect";
import { Csv } from "effect/encoding";
import { type Cell, isEmpty } from "#ui/sheet/Cell.ts";
import { seen } from "#ui/sheet/seen.ts";
import { typedText } from "#ui/sheet/typedText.ts";
import { MOST_PLACES, tooLarge, Unreadable } from "#ui/sheet/Unreadable.ts";

// Excel saves UTF-8 only when asked. Otherwise a European one writes Windows' own letters, in which every byte is one.
function textOf(bytes: Uint8Array) {
	if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) {
		return { sure: true, text: new TextDecoder(bytes[0] === 0xff ? "utf-16le" : "utf-16be").decode(bytes) };
	}
	return Result.try(() => ({ sure: true, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) })).pipe(
		Result.getOrElse(() => ({ sure: false, text: new TextDecoder("windows-1252").decode(bytes) })),
	);
}

function delimiterOf(text: string) {
	const head = text.replace(/"[^"]*"/gu, "").split(/\r\n|\r|\n/u, 20);
	const counts = [";", "\t", ","].map((sign) => [sign, head.filter((line) => line.includes(sign)).length] as const);
	return counts.reduce((most, each) => (each[1] > most[1] ? each : most))[0];
}

// In a CSV Excel writes what it shows: ##### where a column is too narrow, and 4.00638E+12 for a long number. A bank writes ="0123" to keep the zero.
function cellOf(written: string): Cell {
	const text = typedText(written.replace(/^="(?<text>.*)"$/su, "$<text>"));
	if (/^#(?:#+|[\p{Lu}\d/]+[!?]|N\/A|NV)$/u.test(text)) {
		return {
			shown: text,
			value: null,
			wrong: text.startsWith("##") ? "Excel wrote no value, because the column is too narrow" : "Excel could not work this out",
		};
	}
	return /^-?\d(?:[.,]\d+)?E\+\d+$/u.test(text)
		? { shown: text, value: null, wrong: "Excel cut a long number short here. Format the column as 0 and save again" }
		: text;
}

function strange(lines: readonly (readonly string[])[]) {
	return [...new Set(lines.flat().filter((text) => /\P{ASCII}/u.test(text)))].slice(0, 3);
}

export function readCsv(bytes: Uint8Array) {
	const { sure, text: all } = textOf(bytes);
	const text = all.replace(/^sep=.\r?\n/u, "").replace(/(?<before>^|[;,\t])=(?<quoted>"(?:[^"]|"")*")(?=[;,\t]|\r?$)/gmu, "$<before>$<quoted>");
	const delimiter = delimiterOf(text);
	if (text.length - text.replaceAll(delimiter, "").replace(/[\r\n]/gu, "").length > MOST_PLACES) {
		return Effect.fail(tooLarge);
	}
	return Stream.make(text).pipe(
		Stream.pipeThroughChannel(Csv.decodeString({ delimiter })),
		Stream.runCollect,
		Effect.map((lines) => [
			{
				isText: true,
				lines: lines
					.map((line, at) => ({ at: at + 1, cells: line.map((written) => cellOf(seen(written))), hidden: false }))
					.filter(({ cells }) => !cells.every(isEmpty)),
				name: "",
				unsure: sure ? [] : strange(lines),
			},
		]),
		Effect.mapError(
			({ line }) =>
				new Unreadable({
					message: `Line ${line} of this file can't be read. A quotation mark stands in the wrong place. Open it in Excel, save it as .xlsx and choose that.`,
				}),
		),
	);
}
