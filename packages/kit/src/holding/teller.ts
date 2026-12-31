import { trusted } from "#adapters/trusted.ts";
import type { Press } from "#holding/Press.ts";

// What came of a command: the message that the page wants to hear, or the words of its failure.
export type Outcome = { readonly _tag: "Answered"; readonly sends: unknown } | { readonly _tag: "Failed"; readonly words: string };

export type What =
	| Outcome
	| { readonly _tag: "Confirmed" | "QuestionSettled" | "Redrawn" | "Refused" | "Settled" | "Waited" }
	| { readonly _tag: "Opened"; readonly item?: string | undefined; readonly sends: unknown }
	| { readonly _tag: "Pressed"; readonly press: Press }
	| { readonly _tag: "Shut"; readonly sends?: unknown };

export class Told {
	readonly #holder: object | undefined;
	readonly what: What;

	constructor(holder: object | undefined, what: What) {
		this.#holder = holder;
		this.what = what;
	}

	isFor(holder: object) {
		return this.#holder === undefined || this.#holder === holder;
	}
}

export type Tell = (what: What) => never;

// Tells one control what happened to it, and without a holder whichever gets it. It travels as a message of the page, because the page draws
// what opens. No page ever gets one, so it fits where any message does.
export function teller(holder: object | undefined): Tell {
	return (what) => trusted<never>(new Told(holder, what));
}
