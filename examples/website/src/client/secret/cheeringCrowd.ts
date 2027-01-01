import { Array as Arr } from "effect";
import type { Html } from "effect/ui/html";
import { creature } from "#client/creature/creature.ts";
import { repeatedPetals } from "#client/scenes/flower/repeatedPetals.ts";
import type { Petals } from "#modules/chalk/Flower.ts";
import type { PublicCreature } from "#modules/chalk/shapes.ts";

const FAN_PLACES = [
	{ scale: 1.15, x: 168, y: 166 },
	{ scale: 1.1, x: 62, y: 140 },
	{ scale: 1.15, x: 270, y: 138 },
	{ scale: 0.95, x: 115, y: 172 },
	{ scale: 0.95, x: 222, y: 176 },
	{ scale: 1, x: 8, y: 168 },
	{ scale: 1, x: 318, y: 170 },
];
const FIRST_FAN_DELAY_SECONDS = 1;
const DELAY_BETWEEN_FANS_SECONDS = 0.13;

function flowerOnStem<M>(h: Html.H<M>, petals: typeof Petals.Type) {
	return [
		h.path.class("flower-stem").attr("d", "M13 48 4 6"),
		h.g
			.class("flower-petals", "held-flower")
			.attr("transform", "translate(4 2) scale(.019)")
			.children(repeatedPetals(h, petals), h.circle.class("flower-centre").attr("r", "170")),
	];
}

// The creatures of other visitors as fans: each holds up a copy of the flower that this visitor has just drawn. There is room for seven. A fan is
// three groups, because CSS grows the outer one, lets the middle one jump and would overwrite the place that the inner one has.
export function cheeringCrowd<M>(h: Html.H<M>, fans: readonly (typeof PublicCreature.Type)[], petals: typeof Petals.Type) {
	return h.svg
		.class("cheering-crowd")
		.attrs({ "aria-hidden": "true", viewBox: "0 0 376 236" })
		.children(
			Arr.zip(fans, FAN_PLACES).map(([fan, { scale, x, y }], index) => {
				const placedFan = h.g
					.attr("transform", `translate(${x} ${y}) scale(${scale})`)
					.children(flowerOnStem(h, petals), creature(h, fan, { pose: "still" }).attrs({ height: "59", width: "66" }));
				return h.g
					.key(`${fan.id}`)
					.class("fan")
					.style({ "--delay": `${FIRST_FAN_DELAY_SECONDS + index * DELAY_BETWEEN_FANS_SECONDS}s` })
					.children(h.g.class("jumping-fan").children(placedFan));
			}),
		);
}
