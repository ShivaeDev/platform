import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { watched } from "@shivaedev/client/ui/answers.ts";

export interface Asks {
	readonly answer: (query: Atom.Atom<unknown>) => AsyncResult.AsyncResult<unknown, unknown>;
}

// A view decides what it asks while it draws, so a form reads one atom, and what its view asks through it is what that atom depends on. An
// answer that is already there stands in the first drawing. A later one makes this anew, which draws the form once more, and a question that
// this drawing no longer asks is let go.
const asks = Atom.family((_form: string) => Atom.make((get): Asks => ({ answer: (query) => get(watched(query)) })).pipe(Atom.setIdleTTL(0)));

export const FormAsks = UiAtom.family(asks, { name: "FormAsks" });
