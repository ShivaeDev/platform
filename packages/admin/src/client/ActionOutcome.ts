import { Option } from "effect";
import { createElement } from "react";
import type { ResultState } from "@shivaedev/react/client/resultState.ts";

export function ActionOutcome<A>({
	action,
	done,
	failed,
}: {
	readonly action: ResultState<A, unknown>;
	readonly done: (value: A) => string;
	readonly failed: string;
}) {
	if (Option.isSome(action.cause)) {
		return createElement("p", { className: "text-destructive text-sm", role: "alert" }, failed);
	}
	if (Option.isSome(action.data)) {
		return createElement("p", { className: "text-muted-foreground text-sm", role: "status" }, done(action.data.value));
	}
	return null;
}
