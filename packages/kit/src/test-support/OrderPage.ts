import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Badge } from "#Badge.ts";
import { Button } from "#Button.ts";
import { Card } from "#Card.ts";
import { Checkbox } from "#Checkbox.ts";
import { Choice } from "#Choice.ts";
import { Choices } from "#Choices.ts";
import { DrawnField } from "#DrawnField.ts";
import { Field } from "#Field.ts";
import { IconButton } from "#IconButton.ts";
import { Input } from "#Input.ts";
import { Notice } from "#Notice.ts";
import { Select } from "#Select.ts";
import { Switch } from "#Switch.ts";
import { Textarea } from "#Textarea.ts";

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

const EMPTY: typeof Model.Type = { by: "Post", gift: false, mail: false, name: "", note: "", sent: false, size: "", tried: false };

function noteField(h: Html.H<typeof Message.Type>, note: string) {
	return DrawnField(h, {
		draw: (attributes) =>
			h.div(
				Textarea(h)
					.attrs(attributes)
					.value(note)
					.on("input", ({ value }) => Message.Wrote({ note: value })),
				`${20 - note.length} letters left`,
			),
		label: "Note",
		labelHidden: true,
		name: "note",
	});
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
				Field(h, {
					control: Input(h)
						.value(model.name)
						.on("input", ({ value }) => Message.Typed({ name: value })),
					error: model.tried && model.name === "" ? "Who is it for?" : undefined,
					hint: "It stands on the mug",
					label: "Name",
					name: "name",
				}),
				Field(h, {
					control: Select(h)
						.value(model.by)
						.on("change", ({ value }) => Message.Shipped({ by: value }))
						.children(h.option("Post"), h.option("Courier")),
					label: "Sent by",
					name: "by",
				}),
				noteField(h, model.note),
				Choices(h, { error: model.tried && model.size === "" ? "Pick a size" : undefined, label: "Size", name: "size", required: true }).children(
					["Small", "Large"].map((size) =>
						Choice(h, { group: "size", word: size })
							.checked(model.size === size)
							.on("change", Message.Picked({ size })),
					),
				),
				Checkbox(h, "Wrap it as a gift", { hint: "In blue paper", name: "gift" })
					.checked(model.gift)
					.on("change", ({ checked }) => Message.Gifted({ gift: checked })),
				Switch(h, "Mail me when it leaves")
					.checked(model.mail)
					.on("change", ({ checked }) => Message.Mailed({ mail: checked })),
				IconButton(h, { label: "Start over" }).on("click", Message.Cleared()).children(TrashIcon(h)),
				Button(h).attr("type", "submit").children("Order"),
			),
			model.sent && Notice(h).children("Ordered"),
			Card(h, { description: "What we make", title: "Your mug" }).children(
				Badge(h).children(model.size === "" ? "No size yet" : model.size),
				model.gift && Badge(h).children("Gift"),
				model.mail && Badge(h).children("Mail"),
				h.p(`By ${model.by}`),
				h.p(model.note),
			),
		),
});
