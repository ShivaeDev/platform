import { Atom } from "effect/reactivity";
import { UiAtom } from "effect/ui";
import { newId } from "#adapters/newId.ts";

export interface Went {
	readonly args?: unknown;
	readonly id: string;
	readonly text: string;
}

// What somebody has written and not sent. `id` belongs to these words, so other words are another message for the server. `went` is the last message
// that went out, until it is known that it arrived. `fills` counts what came from outside the field, and `goes` says that it is to be sent at once.
export interface DraftText {
	readonly fills: number;
	readonly goes: boolean;
	readonly id: string;
	readonly text: string;
	readonly went?: Went | undefined;
}

export function written(text: string, fills = 0, goes = false): DraftText {
	return { fills, goes, id: newId(), text };
}

export const kept = Atom.family((_key: string) => Atom.make(written("")).pipe(Atom.keepAlive));

// It stands in the registry of the person who is signed in, so it outlives the field and never shows to the next person.
export const Draft = UiAtom.family(kept, { name: "Draft" });
