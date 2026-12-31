import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { GROUND, JAW, type Plot, TRAP_AT, towards } from "#client/scenes/bugs/plot.ts";

const CRUMBS = 18;

function gulp<M>(h: Html.H<M>, gulps: number, [toX, toY]: readonly [number, number], bend: readonly [number, number]) {
	const back = 1 - gulps;
	const cx = gulps ** 2 * TRAP_AT + 2 * gulps * back * bend[0] + back ** 2 * toX;
	const cy = gulps ** 2 * (GROUND + 6) + 2 * gulps * back * bend[1] + back ** 2 * toY;
	return h.circle.class("gulp").attrs({ cx: `${cx}`, cy: `${cy}`, r: "12" });
}

function crumbs<M>(h: Html.H<M>) {
	return h.g.children(
		Array.from({ length: CRUMBS }, (_, index) =>
			h.circle
				.key(`${index}`)
				.class("crumb")
				.attrs({ cx: `${TRAP_AT}`, cy: `${GROUND}`, r: `${2.5 + (index % 4) * 1.3}` })
				.style({ "--far": `${(index - 8.5) * 12}px`, "--high": `${-70 - ((index * 37) % 90)}px` }),
		),
	);
}

// Quality, a plant with a mouth. It comes out of the ground with a few crumbs of earth.
export function trap<M>(h: Html.H<M>, { sentAt, time, trap: { does, gulps, looksLeft, opens, x, y } }: Plot) {
	if (does === "hides" || sentAt === null) {
		return null;
	}
	const side = looksLeft ? -1 : 1;
	const bend = [towards(TRAP_AT, x, 0.35) - side * 18, towards(GROUND, y, 0.72)] as const;
	const d = `M${TRAP_AT} ${GROUND + 6}Q${bend.join(" ")} ${x} ${y}`;
	return h.g
		.key("trap")
		.children(
			h.path.class("neck").attr("d", d),
			h.path.class("throat").attr("d", d),
			gulps < 1 && gulp(h, gulps, [x, y], bend),
			h.g
				.attr("transform", `translate(${x} ${y}) scale(${side * JAW} ${JAW}) rotate(-8)`)
				.children(art(h, "jaw-low").attr("transform", `rotate(${opens * 0.7})`), art(h, "jaw").attr("transform", `rotate(${-opens})`)),
			h.g.attr("transform", `translate(${TRAP_AT} ${GROUND})`).children(art(h, "rosette").class("rosette")),
			time - sentAt < 0.8 && h.lazy(crumbs),
		);
}
