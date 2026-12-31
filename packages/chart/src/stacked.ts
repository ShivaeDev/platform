import type { Series } from "#ChartOptions.ts";

export interface Span {
	readonly from: number;
	readonly to: number;
}

// Puts each value of a row on top of the one before. Values below zero go down from it.
export function stacked<Row>(
	rows: readonly Row[],
	series: readonly Series<Row>[],
	start: (row: Row) => number = () => 0,
): readonly (readonly Span[])[] {
	const tops = rows.map((row) => ({ down: 0, up: start(row) }));
	return series.map(({ value }) =>
		rows.map((row, index) => {
			const found = value(row) ?? 0;
			const top = tops[index] ?? { down: 0, up: 0 };
			const way = found < 0 ? "down" : "up";
			const from = top[way];
			top[way] = from + found;
			return { from, to: from + found };
		}),
	);
}
