import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { failureWords } from "@shivaedev/client/ui/failureWords.ts";

// The last value of a query stays on the screen while it is read again, and a refusal shows only where there is none.
export function shown<Msg, A, C extends View.Content<Msg, unknown>>(
	h: Html.H<Msg>,
	result: AsyncResult.AsyncResult<A, unknown>,
	view: (value: A) => C,
) {
	return Option.match(AsyncResult.value(result), {
		onNone: () =>
			AsyncResult.isFailure(result)
				? h.main(h.p.attr("role", "alert").children(failureWords(result.cause)))
				: h.p.attr("role", "status").children("Loading…"),
		onSome: view,
	});
}
