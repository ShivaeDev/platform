import { Schema, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Subscription, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { pageHidden } from "@shivaedev/client/pageHidden.ts";
import { screenLock } from "@shivaedev/kit/adapters/screenLock.ts";
import { contents } from "@shivaedev/kit/contents.ts";

// The browser lets go whenever the page is hidden, so coming back asks again.
const whileShown = Atom.toStream(pageHidden).pipe(
	Stream.switchMap((hidden) => (hidden ? Stream.empty : Stream.drain(Stream.scoped(Stream.concat(Stream.fromEffect(screenLock), Stream.never))))),
);

const Holds = Html.component({ message: Schema.Never, model: Schema.Null, name: "KeepScreenOn" }).make({
	init: () => null,
	subscriptions: () => [Subscription.make("screen", "on", () => whileShown)],
	update: ($) => $.model,
	view: contents,
});

// The screen stays on for as long as this is on the page: a timer that runs, a recipe with wet hands. It draws nothing.
export function KeepScreenOn<M>(h: Html.H<M>): View.Content<M, AtomRegistry> {
	return Holds(h, {});
}
