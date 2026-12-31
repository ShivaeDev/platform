import type { View } from "effect/ui";

export type Content<M> = View.Input<M, unknown>;

export interface Look<M> {
	// Its values stand in a list above the table, to pick from.
	readonly filters?: boolean | undefined;
	readonly heading?: "hidden" | undefined;
	readonly none?: View.Input<M> | undefined;
	readonly sorts?: "down" | "up" | undefined;
}
