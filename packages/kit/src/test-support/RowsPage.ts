import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { IconButton } from "#IconButton.ts";
import { Input } from "#Input.ts";
import { Switch } from "#Switch.ts";

export class Remove extends Command.Service<Remove>()("Remove", {
	args: { id: Schema.String },
	error: Schema.Struct({ message: Schema.String }),
	success: Schema.String,
}) {
	static readonly layer = this.toLayer(({ id }) => (id === "bad" ? Effect.fail({ message: "It is still here" }) : Effect.succeed(id)));
}

const Message = UiSchema.TaggedEnum({ Dropped: { id: Schema.String }, Shut: {}, Told: { what: Schema.String } });

export const RowsPage = Html.component({
	message: Message,
	model: Schema.Struct({ ids: Schema.Array(Schema.String), shut: Schema.Boolean, told: Schema.Array(Schema.String) }),
	name: "RowsPage",
}).make({
	init: () => ({ ids: ["a", "b", "bad"], shut: false, told: [] }),
	update: {
		Dropped: ($, { id }) => $.evolve({ ids: $.model.ids.filter((each) => each !== id), told: [...$.model.told, `dropped ${id}`] }),
		Shut: ($) => $.evolve({ shut: !$.model.shut }),
		Told: ($, { what }) => $.evolve({ told: [...$.model.told, what] }),
	},
	view: (h, { ids, shut, told }) =>
		h.main(
			h.ul.children(
				ids.map((id) =>
					h.li.key(id).children(
						Button(h, "Delete", {
							asks: { confirm: `Yes, ${id}`, description: "It is gone", title: `Delete ${id}?` },
							onDone: (gone) => Message.Dropped({ id: gone }),
							runs: Remove.make({ id }),
						}),
						IconButton(h, "Pin", { icon: TrashIcon }).on("click", Message.Told({ what: `pinned ${id}` })),
						Input(h, "Name").value(id),
						Dialog(h, `About ${id}`, { button: Button(h, "About").key(id) }, (close) => [
							Button(h, "Tell", { asks: { description: "Everybody hears it", title: "Tell?" } }).on("click", Message.Told({ what: `told ${id}` })),
							Button(h, "Done").on("click", close),
						]),
					),
				),
			),
			Switch(h, "Loud", { asks: { confirm: "Be loud", description: "Everybody hears it", title: "Loud?" } })
				.checked(false)
				.on("change", ({ checked }) => Message.Told({ what: `loud ${checked}` })),
			Button(h, "Once", { disabled: shut }).on("click", Message.Shut()),
			h.button.on("click", Message.Dropped({ id: "a" })).children("Somebody else"),
			h.output.children(told.join(", ")),
		),
});
