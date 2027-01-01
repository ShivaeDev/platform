import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Popover } from "@shivaedev/kit/Popover.ts";
import { Bucket } from "#client/bucket.ts";
import { companion } from "#client/companion.ts";
import { creature } from "#client/creature/creature.ts";
import { dressForm } from "#client/dressForm.ts";
import { INK } from "#client/ink.ts";
import { toolbar } from "#client/tools/toolbar.ts";
import { Hand } from "#client/tools/toolbox.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";

const Events = UiSchema.TaggedEnum({ Took: { hand: Hand } });

// What a visitor has: a creature with its wardrobe, and the tools.
export function tools(visitor: ContractClient<typeof Visitor>) {
	const Dress = dressForm(visitor);
	return part("Tools", {
		events: Events,
		props: { bucket: Bucket, hand: Hand },
		queries: () => ({ answer: asResult(visitor.mine.query()) }),
		view: (h, { answer, bucket, hand }) => {
			const mine = AsyncResult.getOrElse(answer, () => undefined);
			const { strength, tool } = hand;
			const isDry = bucket.isEmpty;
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
					toolbar(h, hand, bucket, (next) => Events.Took({ hand: next })),
				);
		},
	});
}
