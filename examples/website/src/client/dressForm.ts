import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { creature } from "#client/creature.ts";
import { INK } from "#client/ink.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

export function dressForm({ dress }: ContractClient<typeof Visitor>) {
	return form(dress, (look, { h, save }) => [
		h.div.class("mirror").children(creature(h, { colour: look.colour.value ?? "yellow", hat: look.hat.value ?? "none", name: "" }, "chalk")),
		look.name("Name"),
		look.colour.draw("Colour", (colour) =>
			h.div.class("swatches").children(COLOURS.map((each) => colour.pick(h.label.style({ background: INK[each] }), each, each))),
		),
		look.hat("Hat", { leaf: "Leaf", none: "No hat", party: "Party", top: "Top hat" }),
		save("That’s me"),
	]);
}
