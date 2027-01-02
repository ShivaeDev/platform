import type { ArrangedTable } from "#arrangeTable.ts";
import { fileColumn } from "#fileColumn.ts";

// The file holds what the table shows, and a number as a number.
export function sheetOf<M>({ columns, matching }: Pick<ArrangedTable<M>, "columns" | "matching">, group?: (row: object) => string) {
	const shown = columns.flatMap(({ look, name }, place) =>
		look.heading === "hidden"
			? []
			: [{ cells: fileColumn(matching.map(({ cells }) => cells[place] ?? { content: undefined, text: "", value: undefined })), name }],
	);
	// A heading above some rows has no place in a file that somebody sorts.
	const all = group === undefined ? shown : [...shown, { cells: matching.map(({ row }) => group(row)), name: "Group" }];
	return [all.map(({ name }) => name), ...matching.map((_, at) => all.map(({ cells }) => cells[at] ?? ""))];
}
