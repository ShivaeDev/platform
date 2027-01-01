import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Popover } from "@shivaedev/kit/Popover.ts";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { creature } from "#client/creature/creature.ts";
import { lookForm } from "#client/lookForm.ts";
import { ownCreature } from "#client/ownCreature.ts";
import { RateLimit } from "#client/tokenBucket.ts";
import { toolbar } from "#client/tools/toolbar.ts";
import { ToolInHand } from "#client/tools/toolbox.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";

const Events = UiSchema.TaggedEnum({ ToolChanged: { hand: ToolInHand } });

// The visitor's own controls: their creature as a button that opens the form for its look, the toolbar, and while a tool is in hand the creature that
// carries it at the mouse. `--chalk-colour` is the chosen chalk colour, which the pictures of the tools are drawn in.
export function visitorTools(visitor: ContractClient<typeof Visitor>) {
	const LookForm = lookForm(visitor);
	return part("Tools", {
		events: Events,
		props: { hand: ToolInHand, rateLimit: RateLimit },
		queries: () => ({ lookResult: asResult(visitor.ownCreature.query()) }),
		view: (h, { rateLimit, hand, lookResult }) => {
			const look = AsyncResult.getOrElse(lookResult, () => undefined);
			const { strength, tool } = hand;
			return h.div
				.class("visitor-tools")
				.style({ "--chalk-colour": CHALK_COLOURS[hand.colour] })
				.children(
					look !== undefined && tool !== "none" && ownCreature(h, { hand: { strength, tool }, isOutOfTokens: rateLimit.isUsedUp, look }),
					look !== undefined
						&& Popover(
							h,
							"Your creature",
							{ button: Button(h, look.name, { icon: (icon) => creature(icon, look), variant: "outline" }).class("own-creature-button") },
							(close) => LookForm(h, { ...look, onDone: close }),
						),
					toolbar(h, hand, rateLimit, (changedHand) => Events.ToolChanged({ hand: changedHand })),
				);
		},
	});
}
