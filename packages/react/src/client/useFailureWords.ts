import { Cause, Option } from "effect";
import type { ReactNode } from "react";
import { FieldFailure, Invalid } from "@shivaedev/form/shape.ts";
import { useFailureLayout } from "#client/useFailureLayout.ts";

// The words a notice would have used, for a call that is `silent`. What a form already says beside an input is not said again.
export function useFailureWords(cause: Option.Option<Cause.Cause<unknown>>): ReactNode {
	const layoutOf = useFailureLayout();
	if (Option.isNone(cause) || onField(cause.value)) {
		return undefined;
	}
	return layoutOf({ cause: cause.value, retry: undefined, retrying: false }).message;
}

function onField(cause: Cause.Cause<unknown>): boolean {
	return Option.exists(Cause.findErrorOption(cause), (error) => error instanceof FieldFailure || error instanceof Invalid);
}
