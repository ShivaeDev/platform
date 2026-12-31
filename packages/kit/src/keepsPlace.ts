import { Effect, Stream } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { contents } from "#contents.ts";
import { keepsFocusIn } from "#keepsFocusIn.ts";

const KeepsPlace = Mount.makeStream("KeepsPlace", {}, (place: HTMLElement) =>
	Stream.callback<never>(() =>
		Effect.acquireRelease(
			Effect.sync(() => keepsFocusIn(place)),
			(end) => Effect.sync(end),
		),
	),
);

// A box that nobody sees. When what somebody pressed in it goes with its answer, the focus goes to what is there instead, which is also how
// a screen reader hears that something changed.
export function keepsPlace<M>(h: Html.H<M>) {
	return contents(h).onMount(KeepsPlace());
}
