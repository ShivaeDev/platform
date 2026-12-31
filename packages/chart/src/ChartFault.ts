import { Result, Schema } from "effect";
import { Html } from "effect/ui/html";

// Fails with what the app's function threw, so that it is reported like any other failure of the page.
// The chart around it goes on, and is drawn again when the next change is right.
export const ChartFault = Html.component({
	message: Schema.Never,
	model: Schema.Struct({}),
	name: "ChartFault",
	props: Schema.Struct({ error: Schema.Unknown }),
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: ({ props }) => Result.getOrThrow(Result.fail(props.error)),
});
