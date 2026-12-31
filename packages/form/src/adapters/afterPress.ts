import { Effect, Schema } from "effect";
import { Command } from "effect/ui";
import { FormMessage } from "#ui/core/FormMessage.ts";

const released = Effect.callback<void>((resume) => {
	const ends = new AbortController();
	// The click comes right after the release, so the page may only move once that is through.
	function done() {
		setTimeout(() => resume(Effect.void));
	}
	for (const name of ["mouseup", "pointercancel", "dragend"]) {
		window.addEventListener(name, done, { capture: true, once: true, signal: ends.signal });
	}
	return Effect.sync(() => ends.abort());
});

// A press on another control is what takes the focus from a field. The error of that field would move the control away before the click lands.
export const afterPress = Command.make("Form.afterPress", { args: { id: Schema.String, path: Schema.String }, mode: "switch" }, ({ id, path }) =>
	Effect.suspend(() => (document.querySelector(":active") === null ? Effect.void : released)).pipe(Effect.as(FormMessage.Judged({ id, path }))),
);
