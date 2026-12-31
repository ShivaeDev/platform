import type { Content, Look } from "#Look.ts";

export interface Cell<M> {
	readonly content: Content<M> | undefined;
	readonly list?: readonly (number | string)[] | undefined;
	readonly text: string;
	readonly value: unknown;
}

export interface ReadColumn<M> {
	// What the table remembers it by: its field, since a heading such as "Last 30 days" changes.
	readonly key: string;
	readonly look: Look<M>;
	readonly name: string;
	readonly read: (row: object) => Cell<M>;
}
