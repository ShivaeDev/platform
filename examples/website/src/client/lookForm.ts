import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { creature, DEFAULT_CREATURE } from "#client/creature/creature.ts";
import { randomFraction } from "#client/painting/random.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { COATS, COLOURS, type CreatureLook, FACES, HATS, TEMPERAMENTS, WINGS } from "#modules/chalk/shapes.ts";

type LookWithoutName = Omit<typeof CreatureLook.Type, "name">;

const OPTION_NAMES = {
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
	temperament: { bouncy: "Bouncy", calm: "Calm", jumpy: "Jumpy", lazy: "Lazy", loopy: "Loopy" },
	wings: { bat: "Bat", butterfly: "Butterfly", dragonfly: "Dragonfly", feather: "Feathers", leaf: "Leaves", round: "Round" },
} as const;

// The look before is the seed, because the form works out the next random look while it renders and must get the same one each time.
function randomLookAfter(look: LookWithoutName): LookWithoutName {
	const seed = [...JSON.stringify(look)].reduce((hash, letter) => Math.imul(hash, 31) + (letter.codePointAt(0) ?? 0), 7);
	function pickOption<T>(options: readonly [T, ...T[]], index: number): T {
		return options[Math.floor(randomFraction(seed, index) * options.length)] ?? options[0];
	}
	return {
		coat: pickOption(COATS, 0),
		colour: pickOption(COLOURS, 1),
		face: pickOption(FACES, 2),
		hat: pickOption(HATS, 3),
		temperament: pickOption(TEMPERAMENTS, 4),
		wings: pickOption(WINGS, 5),
	};
}

// Where visitors dress their creature, the small flying figure that stands for them. Each option is a picture of a creature that wears it.
export function lookForm({ changeLook }: ContractClient<typeof Visitor>) {
	return form(changeLook, (look, { h, save, set }) => {
		const currentLook: LookWithoutName = {
			coat: look.coat.value ?? DEFAULT_CREATURE.coat,
			colour: look.colour.value ?? DEFAULT_CREATURE.colour,
			face: look.face.value ?? DEFAULT_CREATURE.face,
			hat: look.hat.value ?? DEFAULT_CREATURE.hat,
			temperament: look.temperament.value ?? DEFAULT_CREATURE.temperament,
			wings: look.wings.value ?? DEFAULT_CREATURE.wings,
		};
		function previewWith(change: Partial<LookWithoutName>) {
			return creature(h, { ...DEFAULT_CREATURE, colour: currentLook.colour, ...change }, { pose: "still" });
		}
		return [
			h.div
				.class("look-preview")
				.children(
					creature(h, { ...currentLook, name: "" }, { pose: "flying" }),
					Button(h, "Surprise me", { variant: "secondary" }).on("click", set(randomLookAfter(currentLook))),
				),
			look.name("Name"),
			h.div
				.class("colour-options")
				.children(look.colour("Colour", OPTION_NAMES.colour, { looks: (option) => h.span.style({ background: CHALK_COLOURS[option] }) })),
			h.div
				.class("look-options")
				.children(look.coat("Coat", OPTION_NAMES.coat, { looks: (option) => [previewWith({ coat: option }), OPTION_NAMES.coat[option]] })),
			h.div
				.class("look-options")
				.children(look.hat("Hat", OPTION_NAMES.hat, { looks: (option) => [previewWith({ hat: option }), OPTION_NAMES.hat[option]] })),
			h.div
				.class("look-options")
				.children(look.wings("Wings", OPTION_NAMES.wings, { looks: (option) => [previewWith({ wings: option }), OPTION_NAMES.wings[option]] })),
			h.div
				.class("look-options")
				.children(look.face("Face", OPTION_NAMES.face, { looks: (option) => [previewWith({ face: option }), OPTION_NAMES.face[option]] })),
			look.temperament("How it flies", OPTION_NAMES.temperament),
			save("That’s me"),
		];
	});
}
