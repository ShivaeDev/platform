import { Arbitrary, Effect, type Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { Cell } from "#ui/sheet/Cell.ts";
import { columnsOf } from "#ui/sheet/columnsOf.ts";
import { findSheet } from "#ui/sheet/findHeadings.ts";
import { leftOut } from "#ui/sheet/headingsOf.ts";
import { lineOf } from "#ui/sheet/Line.ts";
import { isOpen } from "#ui/sheet/places.ts";
import { readSheet } from "#ui/sheet/read.ts";
import { readRows } from "#ui/sheet/readRows.ts";
import { rowPlan } from "#ui/sheet/rowPlan.ts";
import type { Answers } from "#ui/sheet/written/Writing.ts";
import type { Column, RowFields } from "#ui/types/RowFields.ts";

export type Cells = readonly (readonly Cell[])[];
type ListOf<F extends Schema.Struct.Fields> = Schema.$Array<Schema.Struct<F>>;

function sheetsIn(file: Cells | Uint8Array | string) {
	if (typeof file !== "string" && !(file instanceof Uint8Array)) {
		return Effect.succeed([{ isText: false, lines: file.flatMap((cells, at) => lineOf(at + 1, cells)), name: "Sheet1", unsure: [] }]);
	}
	return readSheet(new File([typeof file === "string" ? file : new Uint8Array(file)], "list"));
}

// What the page would save, ask and tell, for the rows that a command takes.
const readsList = Effect.fnUntraced(function* <F extends Schema.Struct.Fields>(
	list: ListOf<F>,
	view: (row: RowFields<F>) => readonly Column<string>[],
	file: Cells | Uint8Array | string,
	answers: Answers = {},
) {
	const row = rowPlan(list.ast);
	const columns = columnsOf(row.plan, view);
	const sheets = yield* sheetsIn(file);
	const { sheet: place, ...headings } = findSheet(sheets, columns);
	const sheet = sheets[place] ?? { isText: false, lines: [], name: "", unsure: [] };
	const { faults, numbers, rows, unclear } = readRows({ columns, row }, sheet, { ...headings, answers, isKnown: false, refused: {} });
	return {
		asks: unclear,
		left: leftOut(sheet.lines, headings),
		numbers,
		open: columns.filter((column) => isOpen(column, headings.places[column.path], leftOut(sheet.lines, headings).length > 0)).map(({ name }) => name),
		rows,
		says: faults.map(({ column, line, words }) => `${line} ${column}: ${words}`),
	};
});

export const sheetStory = storyKit({
	create: () => Effect.succeed({}),
	name: "rows from a file",
	stages: [],
	verbs: (_, { tell }) => ({
		// What the law says of the first thing for which it doesn't hold, made as small as it goes.
		breaks: <S extends Schema.Codec<unknown>, E>(given: S, law: (given: S["Type"]) => Effect.Effect<boolean, E>) =>
			Effect.map(Arbitrary.checkEffect(Arbitrary.schema(given), law, { runs: 200, seed: 7 }), Arbitrary.formatCheckFailure),
		opens: (bytes: Uint8Array) =>
			Effect.match(
				Effect.tap(sheetsIn(bytes), () => Effect.sync(() => tell("the file opens"))),
				{ onFailure: ({ _tag }) => _tag, onSuccess: (sheets) => sheets },
			),
		reads: readsList,
		refuses: (...parts: readonly (string | Uint8Array<ArrayBuffer>)[]) =>
			Effect.map(Effect.flip(readSheet(new File([...parts], "list"))), ({ message }) => message),
	}),
});
