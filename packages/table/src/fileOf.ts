import type { ArrangedTable } from "#arrangeTable.ts";
import { sheetOf } from "#sheetOf.ts";
import { writeWorkbook } from "#writeWorkbook.ts";

// The Excel file of a table. Its code loads only once somebody presses the button.
export function fileOf<M>(table: ArrangedTable<M>, group?: (row: object) => string) {
	return writeWorkbook(sheetOf(table, group));
}
