import type { View } from "effect/ui";
import type { Tell } from "#holding/teller.ts";
import type { Name } from "#naming/Name.ts";

export interface Holding {
	readonly open: boolean;
	readonly running: boolean;
	readonly tell: Tell;
	// What a person chose, from the press until the page says the same.
	readonly wants: unknown;
}

export interface Opening {
	readonly item?: string | undefined;
	readonly open: boolean;
	readonly tell: Tell;
}

// `is`: what the page says that a box or a choice is, and nothing for a button. `panel` is drawn only while it is open or on its way out, so
// what is closed costs a page nothing.
export interface Drawn<M, R> {
	readonly control: (holding: Holding) => View.Content<M, R>;
	readonly is?: unknown;
	readonly panel?: ((opening: Opening) => View.Content<M, R> | undefined) | undefined;
}

export class Drawing {
	readonly drawn: Drawn<unknown, unknown>;
	readonly name: Name;

	constructor(drawn: Drawn<unknown, unknown>, name: Name) {
		this.drawn = drawn;
		this.name = name;
	}
}
