import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { focusOnMount } from "#client/focusOnMount.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { Placement } from "#modules/chalk/shapes.ts";

const Events = UiSchema.TaggedEnum({ Closed: {}, TextSaved: { id: Schema.Int, slicesLeft: Schema.Int } });
const Message = UiSchema.TaggedEnum({ FormSaved: { id: Schema.Int, slicesLeft: Schema.Int }, PressedNeverMind: {} });

// The small form that opens where a visitor taps the page, to write a text in chalk there. Others see the text only once it is saved. `x` and `y` are
// thousandths of the sheet's width and height.
export function noteEditor(visitor: ContractClient<typeof Visitor>) {
	const TextForm = form(visitor.writeText, (fields, { save }) => [
		fields.text("What you write", { label: "hidden", placeholder: "Write something" }),
		save("Put it up", "Putting it up…"),
	]);
	return Html.component({ events: Events, message: Message, model: Schema.Struct({}), name: "NoteEditor", props: Placement }).make({
		init: () => ({}),
		update: {
			FormSaved: ($, { id, slicesLeft }) => $.emit(Events.TextSaved({ id, slicesLeft })),
			PressedNeverMind: ($) => $.emit(Events.Closed()),
		},
		view: (h) => {
			const { colour, sheet, x, y } = h.props;
			return h.div
				.class("note-editor")
				.style({ "--x": `${x / 10}%`, "--y": `${y / 10}%` })
				.onMount(focusOnMount())
				.children(
					TextForm(h, {
						onEmit: { Saved: ({ value }) => Message.FormSaved({ id: value.id, slicesLeft: value.slicesLeft }) },
						props: { colour, sheet, x, y },
					}),
					Button(h, "Never mind", { variant: "ghost" }).on("click", Message.PressedNeverMind()),
				);
		},
	});
}
