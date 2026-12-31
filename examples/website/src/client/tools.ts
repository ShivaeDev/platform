import { Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { creature } from "#client/creature.ts";
import { dressForm } from "#client/dressForm.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";

export const Tool = Schema.Literals(["chalk", "none", "wiper"]);
const Events = UiSchema.TaggedEnum({ Took: { tool: Tool } });
const Message = UiSchema.TaggedEnum({ Dressed: {}, PressedCreature: {}, PressedTool: { tool: Tool } });

const NAMES = { chalk: "Chalk", wiper: "Wiper" } as const;

export function tools(visitor: ContractClient<typeof Visitor>) {
	const Dress = dressForm(visitor);
	return Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({ dressing: Schema.Boolean }),
		name: "Tools",
		props: Schema.Struct({ tool: Tool }),
		reads: { mine: { provider: live(visitor.mine), select: () => undefined } },
	}).make({
		init: () => ({ dressing: false }),
		update: {
			Dressed: ($) => $.set({ dressing: false }),
			PressedCreature: ($) => $.evolve({ dressing: (open) => !open }),
			PressedTool: ($, { tool }) => $.set({ dressing: false }).emit(Events.Took({ tool: tool === $.props.tool ? "none" : tool })),
		},
		view: (h, { dressing }) => {
			const mine = AsyncResult.getOrElse(h.reads.mine, () => undefined);
			return h.div.class("tools").children(
				mine !== undefined
					&& h.button
						.class("own")
						.attrs({ "aria-expanded": `${dressing}`, type: "button" })
						.on("click", Message.PressedCreature())
						.children(creature(h, mine, "nothing"), mine.name),
				(["chalk", "wiper"] as const).map((tool) =>
					h.button
						.key(tool)
						.attrs({ "aria-pressed": `${h.props.tool === tool}`, type: "button" })
						.on("click", Message.PressedTool({ tool }))
						.children(NAMES[tool]),
				),
				dressing && mine !== undefined && h.div.class("wardrobe").children(Dress(h, { onEmit: { Saved: () => Message.Dressed() }, props: mine })),
			);
		},
	});
}
