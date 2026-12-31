import { Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type CopyRefused, copyText } from "@shivaedev/client/adapters/copyText.ts";
import { type ActionState, useAction } from "#client/resultState.ts";

const copy = { run: copyText, runtime: Atom.runtime(Layer.empty) };

export function useCopy(): ActionState<string, void, CopyRefused> {
	return useAction(copy, { failures: { CopyRefused: "message" } });
}
