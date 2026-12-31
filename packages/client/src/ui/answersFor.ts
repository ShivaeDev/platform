import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import type { FailureChoices } from "#failureChoices.ts";
import { type Asked, answersOf, watched } from "#ui/answers.ts";
import { tellingRefreshes } from "#ui/failedRefreshes.ts";

// What the view with this name reads, for each set of queries that it asks.
export function answersFor(name: string, failures: FailureChoices["failures"]) {
	return UiAtom.family(
		Atom.family(({ queries, stays }: Asked) =>
			answersOf(queries, (query) => tellingRefreshes(watched(query), { asked: query, failures, showsOther: stays })),
		),
		{ name: `${name}Answers` },
	);
}
