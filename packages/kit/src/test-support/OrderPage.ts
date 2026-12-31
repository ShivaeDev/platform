import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Badge } from "#Badge.ts";
import { Button } from "#Button.ts";
import { Card } from "#Card.ts";
import { Checkbox } from "#Checkbox.ts";
import { Choice } from "#Choice.ts";
import { Field } from "#Field.ts";
import { Group } from "#Group.ts";
import { IconButton } from "#IconButton.ts";
import { Input } from "#Input.ts";
import { Notice } from "#Notice.ts";
import { Select } from "#Select.ts";
import { Switch } from "#Switch.ts";

const Message = UiSchema.TaggedEnum({
	Cleared: {},
	Gifted: { gift: Schema.Boolean },
	Mailed: { mail: Schema.Boolean },
	Picked: { size: Schema.String },
	Sent: {},
	Shipped: { by: Schema.String },
	Typed: { name: Schema.String },
	Wrote: { note: Schema.String },
});

const Model = Schema.Struct({
	by: Schema.String,
	gift: Schema.Boolean,
	mail: Schema.Boolean,
	name: Schema.String,
	note: Schema.String,
	sent: Schema.Boolean,
	size: Schema.String,
	tried: Schema.Boolean,
});

const CARRIERS: readonly (readonly [string, string])[] = [
	["Post", "Post"],
	["Courier", "Courier"],
];
const EMPTY: typeof Model.Type = { by: "Post", gift: false, mail: false, name: "", note: "", sent: false, size: "", tried: false };

function noteField(h: Html.H<typeof Message.Type>, note: string) {
	return Field(h, "Note", { label: "hidden" }, (attributes) =>
		h.div(
			h.textarea
				.attrs(attributes)
				.value(note)
				.on("input", ({ value }) => Message.Wrote({ note: value })),
			`${20 - note.length} letters left`,
		),
	);
}

export const OrderPage = Html.component({ message: Message, model: Model, name: "OrderPage" }).make({
	init: () => EMPTY,
	update: {
		Cleared: ($) => $.set(EMPTY),
		Gifted: ($, { gift }) => $.evolve({ gift }),
		Mailed: ($, { mail }) => $.evolve({ mail }),
		Picked: ($, { size }) => $.evolve({ size }),
		Sent: ($) => $.evolve({ sent: $.model.name !== "" && $.model.size !== "", tried: true }),
		Shipped: ($, { by }) => $.evolve({ by }),
		Typed: ($, { name }) => $.evolve({ name }),
		Wrote: ($, { note }) => $.evolve({ note }),
	},
	view: (h, model) =>
		h.main(
			h.h1("Order a mug"),
			h.form.on("submit", Message.Sent()).children(
				Input(h, "Name", { error: model.tried && model.name === "" ? "Who is it for?" : undefined, hint: "It stands on the mug" })
					.value(model.name)
					.on("input", ({ value }) => Message.Typed({ name: value })),
				Select(h, "Sent by", CARRIERS, { onPick: (by) => Message.Shipped({ by }), value: model.by }),
				noteField(h, model.note),
				Group(h, "Size", { error: model.tried && model.size === "" ? "Pick a size" : undefined, one: true, required: true }).children(
					["Small", "Large"].map((size) =>
						Choice(h, size, { group: "size" })
							.checked(model.size === size)
							.on("change", Message.Picked({ size })),
					),
				),
				Checkbox(h, "Wrap it as a gift", { hint: "In blue paper" })
					.checked(model.gift)
					.on("change", ({ checked }) => Message.Gifted({ gift: checked })),
				Switch(h, "Mail me when it leaves")
					.checked(model.mail)
					.on("change", ({ checked }) => Message.Mailed({ mail: checked })),
				IconButton(h, "Start over", { icon: TrashIcon }).on("click", Message.Cleared()),
				Button(h, "Order").attr("type", "submit"),
			),
			model.sent && Notice(h, "Ordered"),
			Card(h, "Your mug", { description: "What we make" }).children(
				Badge(h, model.size === "" ? "No size yet" : model.size),
				model.gift && Badge(h, "Gift"),
				model.mail && Badge(h, "Mail"),
				h.p(`By ${model.by}`),
				h.p(model.note),
			),
		),
});
