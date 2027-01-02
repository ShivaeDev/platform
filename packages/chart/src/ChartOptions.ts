import type { DateTime, Duration } from "effect";
import type { View } from "effect/ui";

export type Content<M> = View.Children<M> | View.Children<M>[number];

export interface ChartOptions<M, Row, T, Zero, At extends Date | DateTime.DateTime | Duration.Duration | number, Sideways, Says> {
	readonly at?: ((row: Row) => At) | undefined;
	// Said of the marked row, below its values. Each of several is a line.
	readonly details?: ((row: Row) => T) | undefined;
	readonly href?: ((row: Row) => string | undefined) | undefined;
	// For two charts with the same label on one page. A label that counts its rows needs none.
	readonly key?: string | undefined;
	readonly label: string;
	readonly onPick?: ((row: Row) => NoInfer<M> | undefined) | undefined;
	readonly picked?: ((row: Row) => boolean) | undefined;
	readonly sideways?: Sideways | undefined;
	readonly words?: ((value: number) => Says) | undefined;
	readonly x: (row: Row) => string;
	readonly zero?: Zero | undefined;
}
