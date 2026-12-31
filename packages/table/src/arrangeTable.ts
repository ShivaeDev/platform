import { inOrder, matchingLines } from "#arrange.ts";
import type { ReadColumn } from "#ReadColumn.ts";
import type { Line } from "#readRows.ts";
import type { TableState } from "#TableState.ts";

interface Wishes {
	readonly group?: ((row: object) => string) | undefined;
	readonly showFirst?: number | undefined;
	readonly sorts?: unknown;
}

// Numbers stand on the right, unless a text stands among them.
function isNumeric<M>(lines: readonly Line<M>[], place: number) {
	const known = lines.flatMap(({ cells }) => (cells[place]?.content === undefined ? [] : [typeof cells[place].value]));
	return known.length > 0 && known.every((type) => type === "number");
}

export type ArrangedTable<M> = ReturnType<typeof arrangeTable<M>>;

export function arrangeTable<M>(
	columns: readonly ReadColumn<M>[],
	lines: readonly Line<M>[],
	{ group, showFirst = Number.POSITIVE_INFINITY, sorts }: Wishes,
	state: typeof TableState.Type,
) {
	const first = columns.flatMap(({ key, look }) => (look.sorts === undefined ? [] : [{ key, way: look.sorts }]));
	const wanted = state.sort === null ? first : [state.sort, ...first];
	const orders = sorts === false ? [] : wanted.filter(({ key }) => columns.some((column) => column.key === key));
	const matching = inOrder(matchingLines(lines, columns, state, group), columns, orders);
	const folds = matching.length > showFirst + 1;
	const ticks = new Set(state.ticked);
	return {
		columns,
		first: first[0],
		hidden: folds ? matching.length - showFirst : 0,
		lines,
		matching,
		numbers: new Set(columns.flatMap(({ key }, place) => (isNumeric(lines, place) ? [key] : []))),
		order: orders[0],
		shown: folds && !state.open ? matching.slice(0, showFirst) : matching,
		sorts: sorts !== false,
		state,
		ticks,
	};
}
