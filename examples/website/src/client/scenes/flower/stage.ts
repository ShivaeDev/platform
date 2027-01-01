import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { type FlowerHead, flowerHead } from "#client/scenes/flower/head.ts";
import { neighbours, standingCreature } from "#client/scenes/flower/neighbours.ts";
import { EYE_RADIUS } from "#client/scenes/flower/petals.ts";
import { repeatedPetals } from "#client/scenes/flower/repeatedPetals.ts";
import type { Flower } from "#modules/chalk/Flower.ts";
import type { PublicCreature } from "#modules/chalk/shapes.ts";

interface Stage extends FlowerHead {
	readonly newestFlowers: readonly (typeof Flower.Type)[];
	readonly ownCreature: typeof PublicCreature.Type | undefined;
}

const OWN_CREATURE_X = 136;

function jarWithFlower<M>(h: Html.H<M>, petals: FlowerHead["petals"]) {
	return h.g
		.key("jar")
		.class("flower-jar")
		.children(
			art(h, "jar"),
			h.g
				.attr("transform", "translate(188 367) scale(.021)")
				.class("flower-petals", "chalk-grain")
				.children(repeatedPetals(h, petals), h.circle.class("flower-centre").attr("r", EYE_RADIUS)),
		);
}

function confirmations<M>(h: Html.H<M>) {
	return h.g
		.key("confirmations")
		.class("confirmations", "chalk-grain")
		.children(
			h.g
				.class("logged-in-confirmation")
				.children(h.svgText.attrs({ x: "110", y: "356" }).children("you’re"), h.svgText.attrs({ x: "110", y: "376" }).children("logged in")),
			h.svgText.class("saved-confirmation").attrs({ x: "254", y: "376" }).children("saved"),
		);
}

// The picture of the flower scene: the tallest stem is for the visitor's own flower, and `neighbours` draws the two newest flowers of others beside
// it. Saving a flower also logs the visitor in and gives them a creature, which is their avatar. flower.css then lets this creature appear beside the
// words "you're logged in", and a seed fall into a jar with a small copy of the flower, beside the word "saved".
export function flowerStage<M>(h: Html.H<M>, { newestFlowers, ownCreature, ...head }: Stage) {
	const flowersOfOthers = newestFlowers.filter(({ creature }) => creature.id !== ownCreature?.id);
	return h.svg
		.attrs({
			"aria-label": "A flower bed. Visitors have drawn the flowers on their stems, and the tallest stem waits for yours.",
			role: "img",
			viewBox: "0 0 376 414",
		})
		.children(
			jarWithFlower(h, head.petals),
			neighbours(h, flowersOfOthers),
			art(h, "stem"),
			h.circle.class("falling-seed").attr("r", "7"),
			flowerHead(h, head),
			ownCreature !== undefined
				&& h.g
					.key("planter")
					.class("planter")
					.children(standingCreature(h, ownCreature, OWN_CREATURE_X)),
			confirmations(h),
		);
}
