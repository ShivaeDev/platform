import type { Traits } from "#naming/Name.ts";

// `opened`: the ids in what it opened and in what those that look like it would open, and which of them it is. `read`: the turn in which Effect
// read it last, because a form throws its first drawing away, and the controls in that never stood anywhere.
export interface Known {
	after: Known | undefined;
	before: Known | undefined;
	readonly id: number;
	opened: { readonly all: readonly string[]; readonly at: number } | undefined;
	read: number;
	readonly text: string;
	traits: Traits;
	turn: number;
}

// One control of the drawing that is being named. `crowded` says that more of its kind stand there than were drawn.
export interface Drawn {
	crowded: boolean;
	found: Known | undefined;
	readonly traits: Traits;
}
