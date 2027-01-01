// Meander, the game's PlanShell/StepRows.tsx. A row can stand for a run of steps, and they move together. While selecting, a row is a box.
import type { Html } from "effect/ui/html";
import { Checkbox } from "#Checkbox.ts";
import { ListRow } from "#ListRow.ts";
import { SortableList } from "#SortableList.ts";

interface PlanRow {
	readonly label: string;
	readonly steps: readonly [first: string, ...rest: string[]];
}

interface StepsOptions<M> {
	readonly onSelect: (row: PlanRow, on: boolean) => M;
	readonly onSort: (steps: readonly string[]) => M;
	readonly rows: readonly PlanRow[];
	readonly selected: readonly string[] | null;
}

export function StepRows<M>(h: Html.H<M>, { onSelect, onSort, rows, selected }: StepsOptions<M>) {
	return SortableList(
		h,
		"Steps",
		rows,
		{ id: ({ steps }) => steps[0], name: ({ label }) => label, onPick: (sorted) => onSort(sorted.flatMap(({ steps }) => steps)) },
		(row) =>
			selected === null
				? ListRow(h, row.label, { value: row.steps.length > 1 && `${row.steps.length} times` })
				: Checkbox(h, row.label)
						.checked(selected.includes(row.steps[0]))
						.on("change", ({ checked }) => onSelect(row, checked)),
	);
}
