import type { Html } from "effect/ui/html";
import { chalkDust } from "#client/scenes/flower/chalkDust.ts";
import type { Petal } from "#client/scenes/flower/petals.ts";
import { repeatedPetals } from "#client/scenes/flower/repeatedPetals.ts";

const RING_RADIUS = 88;

function emptyRing<M>(h: Html.H<M>) {
	const label = [h.svgText.attr("y", "-4").children("draw your"), h.svgText.attr("y", "26").children("flower")];
	return h.g
		.class("empty-ring")
		.children(
			h.circle.attrs({ fill: "#1d2220", r: `${RING_RADIUS + 3}` }),
			h.g.class("chalk-grain").children(h.circle.class("ring-dashes").attrs({ pathLength: "48", r: `${RING_RADIUS}` }), label),
		);
}

export interface FlowerHead {
	readonly hasDust: boolean;
	readonly petals: readonly Petal[];
	readonly strokeCount: number;
}

// The top of the tallest stem: a dashed ring that asks for a flower, and over it the petals that the visitor has drawn so far. Petals are saved in
// thousandths of the ring's radius. `strokeCount` is the key of the flower, so each finished stroke makes a new element and plays its animation
// again.
export function flowerHead<M>(h: Html.H<M>, { hasDust, petals, strokeCount }: FlowerHead) {
	return h.g
		.key("head")
		.attr("transform", "translate(188 100)")
		.children(
			emptyRing(h),
			h.g
				.key(`${strokeCount}`)
				.class("flower-petals", "chalk-grain", "own-flower", strokeCount > 0 && "is-popping")
				.children(
					h.g.attr("transform", `scale(${RING_RADIUS / 1000})`).children(repeatedPetals(h, petals)),
					h.circle.class("flower-centre").attr("r", "15"),
					h.circle.class("flower-pupil").attrs({ cy: "1.8", r: "8.8" }),
				),
			hasDust && h.lazy(chalkDust, RING_RADIUS),
		);
}
