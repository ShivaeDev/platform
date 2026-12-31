import { Equal, Hash } from "effect";
import type { View } from "effect/ui";
import type { Me } from "#holding/Held.ts";
import type { Tell } from "#holding/teller.ts";
import type { Name } from "#naming/Name.ts";

export interface Holding {
	readonly me: Me;
	readonly open: boolean;
	readonly running: boolean;
	readonly tell: Tell;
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

export class Drawing implements Equal.Equal {
	readonly drawn: Drawn<unknown, unknown>;
	readonly name: Name;

	constructor(drawn: Drawn<unknown, unknown>, name: Name) {
		this.drawn = drawn;
		this.name = name;
	}

	// Each drawing brings new functions, so it is never the one before, and to compare all that is in it would take longer than to draw.
	[Equal.symbol](that: unknown): boolean {
		return this === that;
	}
	[Hash.symbol](): number {
		return Hash.random(this);
	}
}
