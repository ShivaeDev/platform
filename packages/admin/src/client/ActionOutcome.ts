import { type Cause, Option } from "effect";
import { createElement } from "react";
import type { ResultState } from "@shivaedev/react/client/resultState.ts";

export function ActionOutcome<A>({
	action,
	done,
	failed,
}: {
	readonly action: ResultState<A, unknown>;
	readonly done?: (value: A) => string;
	readonly failed: string | ((cause: Cause.Cause<unknown>) => string);
}) {
	if (Option.isSome(action.cause)) {
		return createElement(
			"p",
			{ className: "text-destructive text-sm", role: "alert" },
			typeof failed === "string" ? failed : failed(action.cause.value),
		);
	}
	if (done !== undefined && Option.isSome(action.data)) {
		return createElement("p", { className: "text-muted-foreground text-sm", role: "status" }, done(action.data.value));
	}
	return null;
}
