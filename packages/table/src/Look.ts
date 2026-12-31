import type { View } from "effect/ui";

export type Content<M> = View.Input<M, unknown>;

export interface Look<M> {
	// Its values stand in a list above the table, to pick from.
	readonly filters?: boolean | undefined;
	// `false` keeps the heading for a screen reader only.
	readonly headed?: false | undefined;
	readonly none?: Content<M> | undefined;
	readonly phone?: false | undefined;
	readonly sorted?: "down" | "up" | undefined;
	readonly sorts?: boolean | undefined;
	readonly wraps?: boolean | undefined;
}
