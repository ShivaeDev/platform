import type { Cause } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useState } from "react";
import { copyText } from "#client/adapters/copyText.ts";
import { type ActionState, useAction } from "#client/resultState.ts";

export function useCopy(): ActionState<string, void, Cause.UnknownError> {
	// Each button has its own atom, so one that was pressed does not say "Copied" for the others.
	const [copy] = useState(() => Atom.fn<string>()(copyText));
	return useAction(copy);
}
