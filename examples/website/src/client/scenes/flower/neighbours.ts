import type { Html } from "effect/ui/html";
import { creature } from "#client/creature/creature.ts";
import { art } from "#client/scenes/art.ts";
import { bloom } from "#client/scenes/flower/bloom.ts";
import type { Flower } from "#modules/chalk/Flower.ts";
import type { Face } from "#modules/chalk/shapes.ts";

const GROUND = 308;

const STEMS = [
	{ head: "translate(314 200) scale(.023)", name: "right", x: 346 },
	{ head: "translate(34 230) scale(.019)", name: "left", x: 66 },
] as const;

export function standing<M>(h: Html.H<M>, who: typeof Face.Type, x: number) {
	return creature(h, who).attrs({ height: "54", width: "60", x: `${x - 34}`, y: `${GROUND - 48}` });
}

// The newest flowers of other people, each with the creature that drew it. A stem that nobody has taken has one of ours, and nobody beside it.
export function neighbours<M>(h: Html.H<M>, flowers: readonly (typeof Flower.Type)[]) {
	return STEMS.map(({ head, name, x }, index) => {
		const flower = flowers[index];
		return h.g
			.key(name)
			.class("neighbour")
			.children(
				art(h, `stem-${name}`),
				flower === undefined
					? art(h, `house-${name}`)
					: h.g.key(`${flower.by.id}`).children(
							h.g
								.attr("transform", head)
								.class("chalked", "grainy", index === 0 && "sketched")
								.children(bloom(h, flower.petals), h.circle.class("eye").attr("r", "170")),
							h.g.class("maker").children(
								standing(h, flower.by, x),
								art(h, "heart")
									.attr("transform", `translate(${x} ${GROUND - 56})`)
									.class("heart"),
							),
						),
			);
	});
}
