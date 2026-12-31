import type { Content } from "#Look.ts";

export interface TableOptions<M, Row, P> {
	readonly chosen?: readonly string[] | undefined;
	readonly empty?: Content<M> | undefined;
	readonly group?: ((row: Row) => string) | undefined;
	readonly highlighted?: ((row: Row) => boolean) | undefined;
	readonly key?: string | undefined;
	readonly label: string;
	readonly onChoose?: ((ids: readonly string[]) => M) | undefined;
	// What each row shows on a phone in place of its columns.
	readonly onPhone?: ((row: Row) => P) | undefined;
	readonly search?: boolean | undefined;
	readonly showFirst?: number | undefined;
}

export interface OptionsWithId<M, Row, P> extends TableOptions<M, Row, P> {
	readonly id?: ((row: Row, place: number) => number | string) | undefined;
}

// The name is what an agent reads first when `id` is missing.
export interface RowsWithoutIdNeedAnIdOption<M, Row, P> extends TableOptions<M, Row, P> {
	readonly id: (row: Row, place: number) => number | string;
}

export type OptionsFor<M, Row, P> = Row extends { readonly id: number | string } ? OptionsWithId<M, Row, P> : RowsWithoutIdNeedAnIdOption<M, Row, P>;
