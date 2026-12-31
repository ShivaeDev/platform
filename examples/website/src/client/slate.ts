import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { takesFocus } from "#client/takesFocus.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { Spot } from "#modules/chalk/shapes.ts";

const Events = UiSchema.TaggedEnum({ Closed: {}, Wrote: { id: Schema.Int, left: Schema.Int } });
const Message = UiSchema.TaggedEnum({ PressedAway: {}, Saved: { id: Schema.Int, left: Schema.Int } });

// Where somebody writes. Nobody else sees the words before they put them up.
export function slate(visitor: ContractClient<typeof Visitor>) {
	const Words = form(visitor.write, (words, { save }) => [
		words.text("What you write", { label: "hidden", placeholder: "Write something" }),
		save("Put it up", "Putting it up…"),
	]);
	return Html.component({ events: Events, message: Message, model: Schema.Struct({}), name: "Slate", props: Spot }).make({
		init: () => ({}),
		update: {
			PressedAway: ($) => $.emit(Events.Closed()),
			Saved: ($, { id, left }) => $.emit(Events.Wrote({ id, left })),
		},
		view: (h) => {
			const { colour, part, x, y } = h.props;
			return h.div
				.class("slate")
				.style({ "--x": `${x / 10}%`, "--y": `${y / 10}%` })
				.onMount(takesFocus())
				.children(
					Words(h, { onEmit: { Saved: ({ value }) => Message.Saved({ id: value.id, left: value.left }) }, props: { colour, part, x, y } }),
					Button(h, "Never mind", { variant: "ghost" }).on("click", Message.PressedAway()),
				);
		},
	});
}
