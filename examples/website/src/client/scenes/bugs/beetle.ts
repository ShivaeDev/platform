import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { type Bug, SIGNS } from "#client/scenes/bugs/plot.ts";
import { paper } from "#client/scenes/paper.ts";

export function beetle<M>(h: Html.H<M>) {
	return [art(h, "bug-legs").class("legs"), art(h, "bug-legs-back").class("legs", "back-legs"), art(h, "bug")];
}

function sign<M>(h: Html.H<M>, index: number) {
	const says = SIGNS[index]?.says ?? [];
	const width = Math.max(...says.map(({ length }) => length)) * 7.7 + 18;
	return h.g.class("sign").children(
		h.path.class("pole").attr("d", "M0 -24V-44"),
		paper(h, { height: 39, turn: -2, width, x: -width / 2, y: -82 }),
		says.map((line, row) =>
			h.svgText
				.key(line)
				.attrs({ y: `${-66 + row * 15.5}` })
				.children(line),
		),
	);
}

function inside<M>(h: Html.H<M>, index: number | null, isUp: boolean) {
	return h.g.class("bug", !isUp && "there").children(index !== null && sign(h, index), beetle(h));
}

export function crawler<M>(h: Html.H<M>, bug: Bug, time: number) {
	const { does, key, sign: index, turn, x, y } = bug;
	const shakes = does === "eats" ? Math.sin(time * 17 + key) * 2.2 : 0;
	return h.g
		.key(`${key}`)
		.attr("transform", `translate(${x} ${y + shakes}) rotate(${turn + shakes}) scale(.92)`)
		.children(h.lazy(inside, index, does === "falls" || does === "walks"));
}
