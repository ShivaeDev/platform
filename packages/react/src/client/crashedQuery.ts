import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { crashMessage } from "#client/crashReports.ts";
import { defectOf } from "#client/useQueryDefect.ts";

// A view shows a crashed query in place, so the render itself succeeds.
export function crashedQuery(registry: AtomRegistry.AtomRegistry): Option.Option<string> {
	const values = [...registry.getNodes().values()].map((node) => Option.getOrUndefined(node.valueOption()));
	const crashes = values.flatMap((value) => (AsyncResult.isAsyncResult(value) ? Option.toArray(defectOf(value)) : []));
	return Option.map(Option.fromUndefinedOr(crashes[0]), crashMessage);
}
