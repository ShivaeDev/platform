import { Schema } from "effect";
import { Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

// Text that nobody saved keeps the person on its page until it is empty.
const Message = UiSchema.TaggedEnum({ Refused: { attempt: Router.Attempt }, Typed: { value: Schema.String } });

export const NewTag = Html.component({
	message: Message,
	model: Schema.Struct({ name: Schema.String, refused: Schema.Int }),
	name: "NewTag",
}).make({
	init: () => ({ name: "", refused: 0 }),
	subscriptions: ({ model }) => (model.name === "" ? [] : [Router.blocked("new tag", (attempt) => Message.Refused({ attempt }))]),
	update: { Refused: ($) => $.evolve({ refused: (refused) => refused + 1 }), Typed: ($, { value }) => $.evolve({ name: () => value }) },
	view: (h, { name, refused }) =>
		h.div(
			h.label(
				"New tag ",
				h.input.attr("value", name).on("input", (event) => Message.Typed({ value: event.value })),
			),
			h.output(`Refused ${refused}`),
		),
});
