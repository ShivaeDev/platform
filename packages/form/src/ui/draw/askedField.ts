import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { choiceField, draftOf } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { mustBeMade } from "#ui/draw/foundField.ts";
import { offeredBy } from "#ui/draw/given.ts";
import { waitingField } from "#ui/draw/waitingField.ts";
import type { From } from "#ui/from.ts";

// A field whose choices are the answer of a query, or nothing as long as there is nothing to ask for.
export function askedField(drawing: Drawing, drawable: Drawable, { pairs, query }: From<unknown, unknown>) {
	const { options, path, plan } = drawable;
	function waits() {
		const none = plan.kind === "many" || plan.kind === "list" ? [] : draftOf(plan, null);
		drawing.drawn.asks.set(path, { must: mustBeMade(plan), none, query });
	}
	if (query === undefined) {
		waits();
		return null;
	}
	const result = drawing.answer(query);
	return Option.match(AsyncResult.value(result), {
		onNone: () => {
			waits();
			return waitingField(drawing, drawable, query, result);
		},
		onSome: (answer) => choiceField(drawing, drawable, offeredBy(plan, pairs(answer), options.null), query),
	});
}
