import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { type Garden, GROUND_Y, interpolate, TRAP_HEAD_SCALE, TRAP_X } from "#client/scenes/bugs/Garden.ts";

const CRUMB_COUNT = 18;
const CRUMBS_SECONDS = 0.8;
const NECK_BOTTOM_Y = GROUND_Y + 6;

interface Point {
	readonly x: number;
	readonly y: number;
}

function pointOnCurve(start: number, bend: number, end: number, fraction: number) {
	const remaining = 1 - fraction;
	return remaining ** 2 * start + 2 * fraction * remaining * bend + fraction ** 2 * end;
}

function swallowedBug<M>(h: Html.H<M>, swallowedFraction: number, head: Point, neckBend: Point) {
	const cx = pointOnCurve(head.x, neckBend.x, TRAP_X, swallowedFraction);
	const cy = pointOnCurve(head.y, neckBend.y, NECK_BOTTOM_Y, swallowedFraction);
	return h.circle.class("trap-swallowed-bug").attrs({ cx: `${cx}`, cy: `${cy}`, r: "12" });
}

function earthCrumbs<M>(h: Html.H<M>) {
	return h.g.children(
		Array.from({ length: CRUMB_COUNT }, (_, index) =>
			h.circle
				.key(`${index}`)
				.class("earth-crumb")
				.attrs({ cx: `${TRAP_X}`, cy: `${GROUND_Y}`, r: `${2.5 + (index % 4) * 1.3}` })
				.style({ "--crumb-top": `${-70 - ((index * 37) % 90)}px`, "--crumb-x": `${(index - (CRUMB_COUNT - 1) / 2) * 12}px` }),
		),
	);
}

// The flytrap plant that stands for Quality, Platform's package of code checks. It bursts out of the ground with a few crumbs of earth, and a
// swallowed bug slides down its neck as a lump.
export function flytrap<M>(h: Html.H<M>, { time, trap, trapSentAt }: Garden) {
	if (trap.activity === "hidden" || trapSentAt === null) {
		return null;
	}
	const { isFacingLeft, jawAngle, swallowedFraction, x, y } = trap;
	const direction = isFacingLeft ? -1 : 1;
	const neckBend = { x: interpolate(TRAP_X, x, 0.35) - direction * 18, y: interpolate(GROUND_Y, y, 0.72) };
	const neck = `M${TRAP_X} ${NECK_BOTTOM_Y}Q${neckBend.x} ${neckBend.y} ${x} ${y}`;
	return h.g
		.key("trap")
		.children(
			h.path.class("trap-neck").attr("d", neck),
			h.path.class("trap-neck-highlight").attr("d", neck),
			swallowedFraction < 1 && swallowedBug(h, swallowedFraction, { x, y }, neckBend),
			h.g
				.attr("transform", `translate(${x} ${y}) scale(${direction * TRAP_HEAD_SCALE} ${TRAP_HEAD_SCALE}) rotate(-8)`)
				.children(art(h, "jaw-low").attr("transform", `rotate(${jawAngle * 0.7})`), art(h, "jaw").attr("transform", `rotate(${-jawAngle})`)),
			h.g.attr("transform", `translate(${TRAP_X} ${GROUND_Y})`).children(art(h, "rosette").class("trap-rosette")),
			time - trapSentAt < CRUMBS_SECONDS && h.lazy(earthCrumbs),
		);
}
