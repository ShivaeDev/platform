import type { Html } from "effect/ui/html";
import { bloom } from "#client/scenes/flower/bloom.ts";
import { dust } from "#client/scenes/flower/dust.ts";
import type { Petal } from "#client/scenes/flower/petals.ts";

function hoop<M>(h: Html.H<M>) {
	const words = [h.svgText.attr("y", "-4").children("draw your"), h.svgText.attr("y", "26").children("flower")];
	return h.g
		.class("hoop")
		.children(
			h.circle.attrs({ fill: "#1d2220", r: "91" }),
			h.g.class("grainy").children(h.circle.class("dashes").attrs({ pathLength: "48", r: "88" }), words),
		);
}

export interface Head {
	readonly dusts: boolean;
	readonly petals: readonly Petal[];
	readonly strokes: number;
}

// The ring that waits for a flower, and the flower as somebody draws it.
export function flowerHead<M>(h: Html.H<M>, { dusts, petals, strokes }: Head) {
	return h.g
		.key("head")
		.attr("transform", "translate(188 100)")
		.children(
			hoop(h),
			h.g
				.key(`${strokes}`)
				.class("chalked", "grainy", "yours", strokes > 0 && "puffs")
				.children(
					h.g.attr("transform", "scale(.088)").children(bloom(h, petals)),
					h.circle.class("eye").attr("r", "15"),
					h.circle.class("pupil").attrs({ cy: "1.8", r: "8.8" }),
				),
			dusts && h.lazy(dust),
		);
}
