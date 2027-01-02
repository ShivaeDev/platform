interface TickedRowsNeedAnId {
	readonly never: never;
}

interface SayTheFirstOrderOnItsColumn {
	readonly never: never;
}

export interface TableOptions<Row, E> {
	readonly downloads?: boolean | undefined;
	readonly empty?: E | undefined;
	readonly group?: ((row: Row) => string) | undefined;
	// For tables with the same label, or one whose label changes.
	readonly key?: string | undefined;
	readonly label: string;
	readonly search?: boolean | undefined;
	readonly showFirst?: number | undefined;
	// `false` where the rows are one page of many, or their order says something.
	readonly sorts?: false | SayTheFirstOrderOnItsColumn | undefined;
}

export interface OptionsWithTicks<Row, E, T> extends TableOptions<Row, E> {
	readonly ticked?: ((rows: readonly Row[]) => T) | undefined;
}

interface OptionsWithoutTicks<Row, E> extends TableOptions<Row, E> {
	readonly ticked?: TickedRowsNeedAnId | undefined;
}

export type OptionsFor<Row, E, T> = [Row] extends [{ readonly id: number | string }] ? OptionsWithTicks<Row, E, T> : OptionsWithoutTicks<Row, E>;
