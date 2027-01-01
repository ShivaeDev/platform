import type { Html } from "effect/ui/html";
import { creature } from "#client/creature/creature.ts";
import { bloom } from "#client/scenes/flower/bloom.ts";
import type { Petals } from "#modules/chalk/Flower.ts";
import type { Face } from "#modules/chalk/shapes.ts";

const PLACES = [
	[168, 166, 1.15],
	[62, 140, 1.1],
	[270, 138, 1.15],
	[115, 172, 0.95],
	[222, 176, 0.95],
	[8, 168, 1],
	[318, 170, 1],
] as const;

// The others hold up the flower that this visitor has just drawn.
export function crowd<M>(h: Html.H<M>, fans: readonly (typeof Face.Type)[], petals: typeof Petals.Type) {
	return h.svg
		.class("crowd")
		.attrs({ "aria-hidden": "true", viewBox: "0 0 376 236" })
		.children(
			fans.slice(0, PLACES.length).map((fan, index) => {
				const [x, y, scale] = PLACES[index] ?? PLACES[0];
				return h.g
					.key(`${fan.id}`)
					.class("fan")
					.style({ "--wait": `${1 + index * 0.13}s` })
					.children(
						h.g.children(
							h.g
								.attr("transform", `translate(${x} ${y}) scale(${scale})`)
								.children(
									h.path.class("stick").attr("d", "M13 48 4 6"),
									h.g
										.class("chalked", "held")
										.attr("transform", "translate(4 2) scale(.019)")
										.children(bloom(h, petals), h.circle.class("eye").attr("r", "170")),
									creature(h, fan, { how: "still" }).attrs({ height: "59", width: "66" }),
								),
						),
					);
			}),
		);
}
