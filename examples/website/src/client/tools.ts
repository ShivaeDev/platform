import { Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { companion } from "#client/companion.ts";
import { creature } from "#client/creature.ts";
import { dressForm } from "#client/dressForm.ts";
import { INK } from "#client/ink.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { CHALKS } from "#modules/chalk/shapes.ts";

export const Tool = Schema.Literals(["chalk", "none", "wiper"]);
const Colour = Schema.Literals(CHALKS);
const Events = UiSchema.TaggedEnum({ Coloured: { colour: Colour }, Took: { tool: Tool } });
const Message = UiSchema.TaggedEnum({ Dressed: {}, PickedColour: { colour: Colour }, PressedCreature: {}, PressedTool: { tool: Tool } });

const NAMES = { chalk: "Chalk", wiper: "Wiper" } as const;

function icon<M>(h: Html.H<M>, tool: keyof typeof NAMES, colour: typeof Colour.Type) {
	const drawn = {
		chalk: () => h.path.attrs({ d: "M5 19 18 6", stroke: INK[colour], "stroke-linecap": "round", "stroke-width": "6" }),
		wiper: () => [
			h.rect.attrs({ fill: "#a27e54", height: "7", rx: "2", width: "22", x: "1", y: "6" }),
			h.rect.attrs({ fill: "#e4e1d6", height: "6", rx: "2", width: "22", x: "1", y: "12" }),
		],
	};
	return h.svg.attrs({ "aria-hidden": "true", height: "20", viewBox: "0 0 24 24", width: "20" }).children(drawn[tool]());
}

function chalks<M>(h: Html.H<M>, chosen: typeof Colour.Type, picks: (colour: typeof Colour.Type) => M) {
	return h.div
		.class("chalks")
		.attrs({ "aria-label": "Colour of the chalk", role: "group" })
		.children(
			CHALKS.map((colour) =>
				h.button
					.key(colour)
					.attrs({ "aria-label": colour, "aria-pressed": `${chosen === colour}`, title: colour, type: "button" })
					.style({ background: INK[colour] })
					.on("click", picks(colour)),
			),
		);
}

export function tools(visitor: ContractClient<typeof Visitor>) {
	const Dress = dressForm(visitor);
	return Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({ dressing: Schema.Boolean }),
		name: "Tools",
		props: Schema.Struct({ colour: Colour, isDry: Schema.Boolean, tool: Tool }),
		reads: { mine: { provider: live(visitor.mine), select: () => undefined } },
	}).make({
		init: () => ({ dressing: false }),
		update: {
			Dressed: ($) => $.set({ dressing: false }),
			PickedColour: ($, { colour }) => $.set({ dressing: false }).emit(Events.Coloured({ colour })),
			PressedCreature: ($) => $.evolve({ dressing: (open) => !open }),
			PressedTool: ($, { tool }) => $.set({ dressing: false }).emit(Events.Took({ tool: tool === $.props.tool ? "none" : tool })),
		},
		view: (h, { dressing }) => {
			const mine = AsyncResult.getOrElse(h.reads.mine, () => undefined);
			const { isDry, tool: chosen } = h.props;
			return h.div.class("tools").children(
				mine !== undefined && chosen !== "none" && companion(h, { isDry, tool: chosen, who: mine }),
				mine !== undefined
					&& h.button
						.class("own")
						.attrs({ "aria-expanded": `${dressing}`, type: "button" })
						.on("click", Message.PressedCreature())
						.children(creature(h, mine, "nothing"), mine.name),
				(["chalk", "wiper"] as const).map((tool) =>
					h.button
						.key(tool)
						.attrs({ "aria-pressed": `${chosen === tool}`, type: "button" })
						.on("click", Message.PressedTool({ tool }))
						.children(icon(h, tool, h.props.colour), NAMES[tool]),
				),
				chosen === "chalk" && chalks(h, h.props.colour, (colour) => Message.PickedColour({ colour })),
				dressing && mine !== undefined && h.div.class("wardrobe").children(Dress(h, { onEmit: { Saved: () => Message.Dressed() }, props: mine })),
			);
		},
	});
}
