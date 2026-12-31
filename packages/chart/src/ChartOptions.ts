import type { ScaleOptions } from "#valueScale.ts";

export interface Series<Row> {
	// Any CSS color. Left out, the series takes the next of the page's own.
	readonly color?: string | undefined;
	readonly name: string;
	readonly value: (row: Row) => number | null | undefined;
}

export interface ChartOptions<M, Row, S extends Series<Row>, T> extends Pick<ScaleOptions, "steps"> {
	readonly href?: ((row: Row) => string | undefined) | undefined;
	readonly key?: string | undefined;
	readonly label: string;
	readonly onPick?: ((row: Row) => M) | undefined;
	// Stays marked while nobody points at another row.
	readonly picked?: Row | undefined;
	readonly series: readonly S[];
	readonly tip?: ((row: Row) => T) | undefined;
	readonly words?: ((value: number) => string) | undefined;
	readonly x: (row: Row) => string;
}
