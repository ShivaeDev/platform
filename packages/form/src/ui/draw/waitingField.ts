import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { isWaitingForConnection } from "@shivaedev/client/ui/readFailure.ts";
import { Group } from "@shivaedev/kit/Group.ts";
import { Asker } from "#ui/draw/Asker.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { emptyList } from "#ui/draw/emptyList.ts";
import { wordsOf } from "#ui/draw/words.ts";

function isUnreadable(result: AsyncResult.AsyncResult<unknown, unknown>) {
	return AsyncResult.isFailure(result) && Option.isNone(AsyncResult.value(result)) && !isWaitingForConnection(result.cause);
}

// A field whose choices are on their way or cannot be read.
export function waitingField(drawing: Drawing, drawable: Drawable, query: unknown, result: AsyncResult.AsyncResult<unknown, unknown>) {
	const { h } = drawing;
	return isUnreadable(result)
		? Group(h, drawable.label, wordsOf(drawing, drawable), () => Asker(h, { key: drawable.path, query }))
		: emptyList(drawing, drawable, { busy: true, says: "Loading…" });
}
