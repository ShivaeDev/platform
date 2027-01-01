// Marginalia, on every page: a phone gives a light tap when something was recorded.
import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { atSuccess } from "@shivaedev/client/ui/atSuccess.ts";
import { contents } from "@shivaedev/kit/contents.ts";

export const phone = { taps: 0 };

const Tap = Command.make("Tap", {}, () =>
	Effect.sync(() => {
		phone.taps += 1;
		return Component.noop;
	}),
);
const Message = UiSchema.TaggedEnum({ Worked: {} });

export const Taps = Html.component({ message: Message, model: Schema.Null, name: "Taps" }).make({
	init: () => null,
	subscriptions: () => [atSuccess(() => Message.Worked())],
	update: { Worked: ($) => $.run(Tap.make()) },
	view: contents,
});
