import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { between, FLOWER_AT, GROUND, headOf, type Plot, STALK } from "#client/scenes/bugs/plot.ts";

const PETALS = 26;
const LEAVES = [
	{ grows: "scale(1.24 .99)", turn: -64, up: 0.2 },
	{ grows: "scale(1.08 .86)", turn: 60, up: 0.26 },
	{ grows: "scale(1 .8)", turn: -56, up: 0.42 },
	{ grows: "scale(.92 .74)", turn: 58, up: 0.5 },
	{ grows: "scale(.76 .61)", turn: -54, up: 0.64 },
	{ grows: "scale(.72 .58)", turn: 56, up: 0.7 },
];

function petals<M>(h: Html.H<M>, left: number) {
	return h.g.children(
		Array.from({ length: PETALS }, (_, index) => {
			const isBehind = index < PETALS / 2;
			const turn = ((index % 13) * 360) / 13 + (isBehind ? 14 : 0);
			return h.g
				.key(`${index}`)
				.class("petal", (index * 7) % PETALS >= left && "lost")
				.style({
					"--drifts": `${((index * 53) % 70) - 35}px`,
					"--spins": `${((index * 97) % 260) - 130}deg`,
					"--wait": `${((index * 7) % PETALS) * 0.014}s`,
				})
				.children(art(h, isBehind ? "petal-back" : "petal").attr("transform", `rotate(${turn})`));
		}),
	);
}

function leaves<M>(h: Html.H<M>, learnt: number) {
	return h.g.children(
		LEAVES.map(({ grows, turn, up }, index) =>
			h.g
				.key(`${index}`)
				.attr("transform", `translate(${FLOWER_AT} ${GROUND - STALK * up}) rotate(${turn})`)
				.children(h.g.class("leaf", index < learnt && "on").children(art(h, "leaf").attr("transform", grows))),
		),
	);
}

function moodOf({ bugs, health }: Plot) {
	if (health < 0.4) {
		return "daisy-dead";
	}
	return bugs.some(({ does, x }) => does === "eats" || does === "climbs" || x > FLOWER_AT - 110) ? "daisy-afraid" : "daisy-glad";
}

// The flower is the app. It loses petals as it gets eaten, and has one leaf more for everything the agent has learnt.
export function daisy<M>(h: Html.H<M>, plot: Plot) {
	const { health, learnt, time } = plot;
	const { turn, x, y } = headOf(health);
	const left = Math.round(PETALS * between(0, health * 1.08 - 0.04, 1));
	const d = `M${FLOWER_AT} ${GROUND + 6}C${FLOWER_AT} ${GROUND - STALK * 0.45} ${FLOWER_AT + (x - FLOWER_AT) * 0.1} ${GROUND - STALK * (0.92 - 0.12 * health)} ${x} ${y}`;
	return h.g
		.key("daisy")
		.children(
			h.path.class("stalk").attr("d", d),
			h.path.class("shine").attr("d", d),
			h.lazy(leaves, learnt),
			h.g
				.attr("transform", `translate(${x} ${y}) rotate(${turn + Math.sin(time * 1.3) * 1.6})`)
				.children(h.lazy(petals, left), art(h, "daisy"), art(h, moodOf(plot))),
		);
}
