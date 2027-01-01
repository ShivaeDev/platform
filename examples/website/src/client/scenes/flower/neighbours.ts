import type { Html } from "effect/ui/html";
import { creature } from "#client/creature/creature.ts";
import { art } from "#client/scenes/art.ts";
import { EYE_RADIUS } from "#client/scenes/flower/petals.ts";
import { repeatedPetals } from "#client/scenes/flower/repeatedPetals.ts";
import type { Flower } from "#modules/chalk/Flower.ts";
import type { PublicCreature } from "#modules/chalk/shapes.ts";

const GROUND_Y = 308;
const CREATURE_SIZE = { height: "54", width: "60" };
const CREATURE_FEET = { x: 34, y: 48 };

const STEMS = [
	{ creatureX: 346, flowerTransform: "translate(314 200) scale(.023)", side: "right" },
	{ creatureX: 66, flowerTransform: "translate(34 230) scale(.019)", side: "left" },
] as const;

export function standingCreature<M>(h: Html.H<M>, look: typeof PublicCreature.Type, x: number) {
	return creature(h, look).attrs({ ...CREATURE_SIZE, x: `${x - CREATURE_FEET.x}`, y: `${GROUND_Y - CREATURE_FEET.y}` });
}

function plantedFlower<M>(
	h: Html.H<M>,
	{ creature: neighbour, petals }: typeof Flower.Type,
	{ creatureX, flowerTransform, side }: (typeof STEMS)[number],
) {
	return h.g.key(`${neighbour.id}`).children(
		h.g
			.attr("transform", flowerTransform)
			.class("flower-petals", "chalk-grain", side === "right" && "is-newest")
			.children(repeatedPetals(h, petals), h.circle.class("flower-centre").attr("r", EYE_RADIUS)),
		h.g.class("neighbour-creature").children(
			standingCreature(h, neighbour, creatureX),
			art(h, "heart")
				.attr("transform", `translate(${creatureX} ${GROUND_Y - 56})`)
				.class("neighbour-heart"),
		),
	);
}

// The two stems beside the visitor's own. They carry the newest flowers of other visitors, each with the creature of whoever drew it. The newest one
// is on the right, and CSS draws it stroke by stroke when it arrives. While there are fewer than two such flowers, a stem carries a ready-made one
// from art.svg (`house-left`, `house-right`).
export function neighbours<M>(h: Html.H<M>, flowers: readonly (typeof Flower.Type)[]) {
	return STEMS.map((stem, index) => {
		const flower = flowers[index];
		return h.g
			.key(stem.side)
			.class("neighbour")
			.children(art(h, `stem-${stem.side}`), flower === undefined ? art(h, `house-${stem.side}`) : plantedFlower(h, flower, stem));
	});
}
