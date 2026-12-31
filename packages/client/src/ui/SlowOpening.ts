import { Effect, Schema, Stream } from "effect";
import { Subscription } from "effect/ui";
import { Html } from "effect/ui/html";
import { Notices } from "#ui/Notices.ts";

const SLOW = "page is slow";
const telling = Subscription.make(
	SLOW,
	Stream.unwrap(
		Effect.gen(function* () {
			const { close, post } = yield* Notices;
			yield* Effect.sleep("4 seconds");
			const message = "Still loading. Your connection may be slow or gone.";
			yield* Effect.acquireRelease(post({ id: SLOW, kind: "success", message, stays: true }), () => close(SLOW));
			return Stream.never;
		}),
	),
);

// While a page opens the one before it stands and can be used, so somebody whose tap brings nothing for a while has to hear why.
export const SlowOpening = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "SlowOpening",
	props: Schema.Struct({ opening: Schema.Boolean }),
}).make({
	init: () => null,
	subscriptions: ({ props }) => [props.opening && telling],
	update: ($) => $.model,
	view: (h) => h.span.attr("hidden", ""),
});
