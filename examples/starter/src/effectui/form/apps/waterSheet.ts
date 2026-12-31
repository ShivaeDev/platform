import { Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Runs } from "#effectui/form/apps/asIs.ts";
import { changeWater, newWater } from "#effectui/form/apps/marginalia.ts";
import { WaterChange } from "#effectui/form/apps/schemas.ts";
import { sends } from "#effectui/platform.ts";

// Everything around the water form that Marginalia has too: a new entry or a row, closing on save, a delete button, a notice with undo.
const Row = Schema.toType(WaterChange);
type Row = typeof Row.Type;
const Message = UiSchema.TaggedEnum({ Closed: {}, Put: { row: Row }, Saved: { row: Row }, Undid: {} });

export function waterSheet(create: Runs<"NewWater">, change: Runs<"WaterChange">) {
	const New = newWater(create);
	const Change = changeWater(change);
	class PutWater extends Command.Service<PutWater>()("water/Put", { args: { row: Row }, success: Message }) {
		static readonly layer = this.toLayer(
			sends(
				{ run: ({ row }: { readonly row: Row }) => change.run(row) },
				{ onFailure: () => Message.Closed(), onSuccess: (row) => Message.Saved({ row: row as Row }) },
			),
		);
	}
	return Html.component({
		events: UiSchema.TaggedEnum({ Closed: {} }),
		message: Message,
		model: Schema.Struct({ said: Schema.NullOr(Row) }),
		name: "WaterSheet",
		props: Schema.Struct({ now: Schema.Date, row: Schema.NullOr(Row), zone: Schema.String }),
	})
		.make({
			init: () => ({ said: null }),
			update: {
				Closed: ($) => $.emit({ _tag: "Closed" }),
				Put: ($, { row }) => $.evolve({ said: null }).run(PutWater.make({ row })),
				Saved: ($, { row }) => $.evolve({ said: row }).emit({ _tag: "Closed" }),
				Undid: ($) =>
					$.model.said === null ? $.model : $.evolve({ said: null }).run(PutWater.make({ row: { ...$.model.said, deleted: !$.model.said.deleted } })),
			},
			view: (h, { said }) => {
				const { now, row, zone } = h.props;
				const onEmit = { Saved: ({ value }: { readonly value: unknown }) => Message.Saved({ row: value as Row }) };
				return h.div(
					row === null
						? New(h, { onEmit, props: { loggedAt: now, zone } })
						: Change(h, {
								onEmit,
								props: { ...row, zone },
								slots: {
									end: h.button
										.attr("type", "button")
										.on("click", Message.Put({ row: { ...row, deleted: true } }))
										.children("Delete entry"),
								},
							}),
					said !== null && h.p.children(said.deleted ? "Deleted" : "Saved", h.button.on("click", Message.Undid()).children("Undo")),
				);
			},
		})
		.pipe(Component.provide(PutWater.layer));
}
