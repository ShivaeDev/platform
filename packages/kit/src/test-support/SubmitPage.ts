import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "#Button.ts";
import { Input } from "#Input.ts";
import { Row } from "#Row.ts";

export class Import extends Command.Service<Import>()("Import", {
	args: { number: Schema.String },
	error: Schema.Struct({ message: Schema.String }),
	success: Schema.Void,
}) {
	static readonly layer = this.toLayer(({ number }) => (number === "13" ? Effect.fail({ message: "There is no 13" }) : Effect.void));
}

const Message = UiSchema.TaggedEnum({ Told: { what: Schema.String }, Typed: { number: Schema.String } });

export const SubmitPage = Html.component({
	message: Message,
	model: Schema.Struct({ number: Schema.String, told: Schema.Array(Schema.String) }),
	name: "SubmitPage",
}).make({
	init: () => ({ number: "", told: [] }),
	update: { Told: ($, { what }) => $.evolve({ told: [...$.model.told, what] }), Typed: ($, { number }) => $.evolve({ number }) },
	view: (h, { number, told }) =>
		h.main(
			h.form.children(
				Row(h).children(
					Input(h, "Number")
						.value(number)
						.on("input", ({ value }) => Message.Typed({ number: value })),
					Button(h, "Import", {
						disabled: number === "" && "Type a number",
						onDone: Message.Told({ what: `imported ${number}` }),
						runs: Import.make({ number }),
					}).attr("type", "submit"),
				),
			),
			h.form
				.on("submit", Message.Told({ what: "sent" }))
				.children(Input(h, "Word"), Button(h, "Send", { disabled: number === "" && "Type a number" }).attr("type", "submit")),
			h.output.children(told.join(", ")),
		),
});
