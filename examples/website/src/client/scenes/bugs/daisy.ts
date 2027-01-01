import { Number as Num } from "effect";
import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { FLOWER_X, flowerHeadPosition, type Garden, GROUND_Y, isOnFlower, STEM_HEIGHT } from "#client/scenes/bugs/Garden.ts";

const PETALS_PER_RING = 13;
const PETAL_COUNT = 2 * PETALS_PER_RING;
const BUG_IS_CLOSE_X = FLOWER_X - 110;
const LEAF_GROWS_AFTER_NOTE_SHOWN = "0.9s";
const LEAVES = [
	{ angle: -64, scale: "1.24 .99", stemFraction: 0.2 },
	{ angle: 60, scale: "1.08 .86", stemFraction: 0.26 },
	{ angle: -56, scale: "1 .8", stemFraction: 0.42 },
	{ angle: 58, scale: ".92 .74", stemFraction: 0.5 },
	{ angle: -54, scale: ".76 .61", stemFraction: 0.64 },
	{ angle: 56, scale: ".72 .58", stemFraction: 0.7 },
];

function petals<M>(h: Html.H<M>, remainingPetals: number) {
	return h.g.children(
		Array.from({ length: PETAL_COUNT }, (_, index) => {
			const isInBackRing = index < PETALS_PER_RING;
			const angle = ((index % PETALS_PER_RING) * 360) / PETALS_PER_RING + (isInBackRing ? 14 : 0);
			const scatteredIndex = (index * 7) % PETAL_COUNT;
			return h.g
				.key(`${index}`)
				.class("daisy-petal", scatteredIndex >= remainingPetals && "is-lost")
				.style({
					"--petal-drift": `${((index * 53) % 70) - 35}px`,
					"--petal-return-delay": `${scatteredIndex * 0.014}s`,
					"--petal-spin": `${((index * 97) % 260) - 130}deg`,
				})
				.children(art(h, isInBackRing ? "petal-back" : "petal").attr("transform", `rotate(${angle})`));
		}),
	);
}

function leaves<M>(h: Html.H<M>, grownLeafCount: number) {
	return h.g.children(
		LEAVES.map(({ angle, scale, stemFraction }, index) =>
			h.g
				.key(`${index}`)
				.attr("transform", `translate(${FLOWER_X} ${GROUND_Y - STEM_HEIGHT * stemFraction}) rotate(${angle})`)
				.children(
					h.g
						.class("daisy-leaf", index < grownLeafCount && "is-grown")
						.style({ transitionDelay: LEAF_GROWS_AFTER_NOTE_SHOWN })
						.children(art(h, "leaf").attr("transform", `scale(${scale})`)),
				),
		),
	);
}

function faceName({ bugs, health }: Garden) {
	if (health < 0.4) {
		return "daisy-dead";
	}
	return bugs.some((bug) => isOnFlower(bug) || bug.x > BUG_IS_CLOSE_X) ? "daisy-afraid" : "daisy-glad";
}

function stemPath(health: number) {
	const head = flowerHeadPosition(health);
	const lowerBend = `${FLOWER_X} ${GROUND_Y - STEM_HEIGHT * 0.45}`;
	const upperBend = `${FLOWER_X + (head.x - FLOWER_X) * 0.1} ${GROUND_Y - STEM_HEIGHT * (0.92 - 0.12 * health)}`;
	return `M${FLOWER_X} ${GROUND_Y + 6}C${lowerBend} ${upperBend} ${head.x} ${head.y}`;
}

// The flower that stands for the visitor's app. It droops and loses petals while bugs eat it, and grows one leaf for each note with a fix
// that the agent has been shown.
export function daisy<M>(h: Html.H<M>, garden: Garden) {
	const { fixNoteCount, health, time } = garden;
	const { angle, x, y } = flowerHeadPosition(health);
	const swayAngle = Math.sin(time * 1.3) * 1.6;
	const remainingPetals = Math.round(PETAL_COUNT * Num.clamp(health * 1.08 - 0.04, { maximum: 1, minimum: 0 }));
	const stem = stemPath(health);
	return h.g
		.key("daisy")
		.children(
			h.path.class("daisy-stem").attr("d", stem),
			h.path.class("daisy-stem-highlight").attr("d", stem),
			h.lazy(leaves, fixNoteCount),
			h.g
				.attr("transform", `translate(${x} ${y}) rotate(${angle + swayAngle})`)
				.children(h.lazy(petals, remainingPetals), art(h, "daisy"), art(h, faceName(garden))),
		);
}
