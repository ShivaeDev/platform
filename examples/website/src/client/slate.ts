import { Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { takesFocus } from "#client/takesFocus.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { Spot, type Strokes } from "#modules/chalk/shapes.ts";

const Events = UiSchema.TaggedEnum({ Closed: {}, PutUp: { at: Schema.NullOr(Schema.Number), id: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	Pressed: {},
	PressedAway: {},
	PressedPutUp: {},
	Saved: { id: Schema.Int },
	Started: { at: Schema.Number },
});

// Where somebody writes, or decides about what they have drawn. Nobody else sees it before they put it up.
export function slate(visitor: ContractClient<typeof Visitor>) {
	const Words = form(visitor.write, (words, { save }) => [
		words.text("What you write", { label: "hidden", placeholder: "Write something" }),
		save("Put it up", "Putting it up…"),
	]);
	const draw = sends(visitor.draw, { onSuccess: ({ id }) => Message.Saved({ id }) });
	const readClock = ReadClock.make().pipe(Command.map((at) => Message.Started({ at })));
	return Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({ at: Schema.NullOr(Schema.Number) }),
		name: "Slate",
		props: Schema.Struct({ ...Spot.fields, strokes: Schema.Any }),
	}).make({
		init: () => ({ at: null }),
		update: {
			Pressed: ($) => $.run(readClock),
			PressedAway: ($) => $.emit(Events.Closed()),
			PressedPutUp: ($) => $.run(readClock).run(draw($.props)),
			Saved: ($, { id }) => $.emit(Events.PutUp({ at: $.model.at, id })),
			Started: ($, { at }) => $.set({ at }),
		},
		view: (h) => {
			const { part, strokes, x, y }: typeof Spot.Type & { readonly strokes: typeof Strokes.Type } = h.props;
			function words() {
				return Words(h, { onEmit: { Saved: ({ value }) => Message.Saved(value) }, props: { part, x, y } });
			}
			const written = strokes.length === 0;
			return h.div
				.class("slate")
				.onMount(takesFocus())
				.children(
					written ? h.div.on("click", Message.Pressed()).children(words()) : Button(h).on("click", Message.PressedPutUp()).children("Put it up"),
					h.button.class("away").attr("type", "button").on("click", Message.PressedAway()).children("Never mind"),
				);
		},
	});
}
