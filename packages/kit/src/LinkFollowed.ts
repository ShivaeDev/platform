import { Effect, Option, Schema, Stream } from "effect";
import { Router, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Followed = UiSchema.TaggedEnum({ Followed: {} });

// Every press of a link, also of one to the page that is already open, and the phone's own back. What a page keeps in its address while
// somebody types there is neither.
const presses = Stream.unwrap(
	Effect.map(Effect.serviceOption(Router.Router), (found) =>
		Option.match(found, {
			onNone: () => Stream.empty,
			onSome: ({ changes }) =>
				changes.pipe(
					Stream.zipWithPrevious,
					Stream.filter(([before, now]) => Option.exists(before, ({ seq }) => seq === now.seq || now.action !== "replace")),
					Stream.map(() => Followed.Followed()),
				),
		}),
	),
);

// Inside a panel: says that somebody went to a page from it, so the panel never stays over the page they asked for.
export const LinkFollowed = Html.component({ events: Followed, message: Followed, model: Schema.Null, name: "LinkFollowed" }).make({
	init: () => null,
	subscriptions: () => [Subscription.make("@shivaedev/kit/LinkFollowed", presses)],
	update: ($, message) => $.emit(message),
	view: (h) => h.span.attr("hidden", ""),
});
