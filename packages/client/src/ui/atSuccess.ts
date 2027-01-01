import { Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Subscription } from "effect/ui";
import { successes } from "#ui/Notices.ts";

// Among the `subscriptions` of the shell, for what goes with every notice that says something worked, such as the light tap of a phone.
export function atSuccess<Msg>(handler: () => Msg) {
	return Subscription.make(
		"success",
		Atom.toStream(successes).pipe(
			Stream.drop(1),
			Stream.map(() => handler()),
		),
	);
}
