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
	colour: {
		blue: "Blue",
		green: "Green",
		lilac: "Lilac",
		mint: "Mint",
		orange: "Orange",
		pink: "Pink",
		red: "Red",
		sea: "Sea",
		white: "White",
		yellow: "Yellow",
	},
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
			h.div.class("swatches").children(look.colour("Colour", WORDS.colour, { looks: (each) => h.span.style({ background: INK[each] }) })),
			h.div.class("looks").children(look.coat("Coat", WORDS.coat, { looks: (each) => [worn({ coat: each }), WORDS.coat[each]] })),
			h.div.class("looks").children(look.hat("Hat", WORDS.hat, { looks: (each) => [worn({ hat: each }), WORDS.hat[each]] })),
			h.div.class("looks").children(look.wings("Wings", WORDS.wings, { looks: (each) => [worn({ wings: each }), WORDS.wings[each]] })),
			h.div.class("looks").children(look.face("Face", WORDS.face, { looks: (each) => [worn({ face: each }), WORDS.face[each]] })),
			look.manner("How it flies", WORDS.manner),
			save("That’s me"),
		];
	});
}
