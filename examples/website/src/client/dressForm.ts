import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { creature, NOBODY } from "#client/creature/creature.ts";
import { INK } from "#client/ink.ts";
import { chance } from "#client/painting/chance.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { COATS, COLOURS, FACES, HATS, type Look, MANNERS, WINGS } from "#modules/chalk/shapes.ts";

type Dressed = Omit<typeof Look.Type, "name">;

const WORDS = {
	coat: { belly: "Belly", dipped: "Dipped", plain: "Plain", spots: "Spots", stripes: "Stripes" },
	face: { cyclops: "One eye", glasses: "Glasses", grumpy: "Grumpy", laugh: "Laughs", shy: "Shy", smile: "Smiles", wink: "Winks" },
	hat: {
		beanie: "Beanie",
		bow: "Bow",
		cook: "Cook",
		crown: "Crown",
		flower: "Flower",
		halo: "Halo",
		headphones: "Music",
		leaf: "Leaf",
		mushroom: "Mushroom",
		none: "No hat",
		party: "Party",
		propeller: "Propeller",
		top: "Top hat",
		witch: "Witch",
	},
	manner: { bouncy: "Bouncy", calm: "Calm", jumpy: "Jumpy", lazy: "Lazy", loopy: "Loopy" },
	wings: { bat: "Bat", butterfly: "Butterfly", dragonfly: "Dragonfly", feather: "Feathers", leaf: "Leaves", round: "Round" },
} as const;

// Another look by chance. It follows from the one before, so a press always brings a new one.
function another(look: Dressed): Dressed {
	const seed = [...JSON.stringify(look)].reduce((sum, letter) => Math.imul(sum, 31) + (letter.codePointAt(0) ?? 0), 7);
	function one<T>(from: readonly [T, ...T[]], index: number): T {
		return from[Math.floor(chance(seed, index) * from.length)] ?? from[0];
	}
	return { coat: one(COATS, 0), colour: one(COLOURS, 1), face: one(FACES, 2), hat: one(HATS, 3), manner: one(MANNERS, 4), wings: one(WINGS, 5) };
}

export function dressForm({ dress }: ContractClient<typeof Visitor>) {
	return form(dress, (look, { h, save, set }) => {
		const now: Dressed = {
			coat: look.coat.value ?? NOBODY.coat,
			colour: look.colour.value ?? NOBODY.colour,
			face: look.face.value ?? NOBODY.face,
			hat: look.hat.value ?? NOBODY.hat,
			manner: look.manner.value ?? NOBODY.manner,
			wings: look.wings.value ?? NOBODY.wings,
		};
		function worn(change: Partial<Dressed>) {
			return creature(h, { ...NOBODY, colour: now.colour, ...change }, { how: "still" });
		}
		return [
			h.div
				.class("mirror")
				.children(
					creature(h, { ...now, name: "" }, { how: "flies" }),
					Button(h, "Surprise me", { variant: "secondary" }).on("click", set(another(now))),
				),
			look.name("Name"),
			look.colour.draw("Colour", (colour) =>
				h.div.class("swatches").children(COLOURS.map((each) => colour.pick(h.label.style({ background: INK[each] }), each, each))),
			),
			look.coat.draw("Coat", (coat) =>
				h.div
					.class("looks")
					.children(COATS.map((each) => coat.pick(h.label, each, WORDS.coat[each]).children(worn({ coat: each }), WORDS.coat[each]))),
			),
			look.hat.draw("Hat", (hat) =>
				h.div.class("looks").children(HATS.map((each) => hat.pick(h.label, each, WORDS.hat[each]).children(worn({ hat: each }), WORDS.hat[each]))),
			),
			look.wings.draw("Wings", (wings) =>
				h.div
					.class("looks")
					.children(WINGS.map((each) => wings.pick(h.label, each, WORDS.wings[each]).children(worn({ wings: each }), WORDS.wings[each]))),
			),
			look.face.draw("Face", (face) =>
				h.div
					.class("looks")
					.children(FACES.map((each) => face.pick(h.label, each, WORDS.face[each]).children(worn({ face: each }), WORDS.face[each]))),
			),
			look.manner("How it flies", WORDS.manner),
			save("That’s me"),
		];
	});
}
