import { Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Popover } from "@shivaedev/kit/Popover.ts";
import { companion } from "#client/companion.ts";
import { creature } from "#client/creature/creature.ts";
import { dressForm } from "#client/dressForm.ts";
import { INK } from "#client/ink.ts";
import { toolbar } from "#client/tools/toolbar.ts";
import { Hand } from "#client/tools/toolbox.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";

const Events = UiSchema.TaggedEnum({ Took: { hand: Hand } });
const Message = UiSchema.TaggedEnum({ Took: { hand: Hand } });

// What a visitor has: a creature with its wardrobe, and the tools.
export function tools(visitor: ContractClient<typeof Visitor>) {
	const Dress = dressForm(visitor);
	return Html.component({
		events: Events,
		message: Message,
		model: Schema.Null,
		name: "Tools",
		props: Schema.Struct({ hand: Hand, isDry: Schema.Boolean }),
		reads: { mine: { provider: live(visitor.mine), select: () => undefined } },
	}).make({
		init: () => null,
		update: {
			Took: ($, { hand }) => $.emit(Events.Took({ hand })),
		},
		view: (h) => {
			const mine = AsyncResult.getOrElse(h.reads.mine, () => undefined);
			const { hand, isDry } = h.props;
			const { strength, tool } = hand;
			return h.div
				.class("tools")
				.style({ "--ink": INK[hand.colour] })
				.children(
					mine !== undefined && tool !== "none" && companion(h, { hand: { strength, tool }, isDry, who: mine }),
					mine !== undefined
						&& Popover(
							h,
							"Your creature",
							{ button: Button(h, mine.name, { icon: (icon) => creature(icon, mine), variant: "outline" }).class("own") },
							(close) => Dress(h, { onEmit: { Saved: () => close }, props: mine }),
						),
					toolbar(h, hand, (next) => Message.Took({ hand: next })),
				);
		},
	});
}
