import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { creature, INK, JANITOR } from "#client/creature.ts";
import { drawing, placeOf } from "#client/drawing.ts";
import { letters, linesOf } from "#client/letters.ts";
import { rubs } from "#client/rubs.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export interface Showing<M> {
	readonly isFresh: (note: Note) => boolean;
	readonly wipes?: ((id: number) => M) | undefined;
}

function sizeOf({ strokes, text }: Note) {
	const points = strokes?.reduce((sum, { length }) => sum + length, 0) ?? 0;
	if (text === null) {
		return { letters: 0, lines: 3, writingMs: Math.min(2600, 500 + points * 16) };
	}
	const lines = linesOf(text);
	return { letters: Math.max(...lines.map(({ length }) => length)), lines: lines.length, writingMs: 300 + text.length * 55 };
}

function flying<M>(h: Html.H<M>, who: Parameters<typeof creature>[1], holding: "chalk" | "wiper") {
	return h.div
		.key(holding)
		.class("flier")
		.attr("aria-hidden", "true")
		.children(h.div.children(h.div.class("hovers").children(creature(h, who, holding), h.span(who.name))));
}

// A saved note says everything that a window needs to play it: who flies in, what they write and who wipes it away. All of it is CSS.
export function chalk<M>(h: Html.H<M>, note: Note, { isFresh, wipes }: Showing<M>) {
	const { by, id, stage, strokes, text, wiper, x, y } = note;
	if (strokes === null && text === null) {
		return null;
	}
	const goes = stage === "wiped" || stage === "swept";
	const fresh = !goes && isFresh(note);
	const { letters: longest, lines, writingMs } = sizeOf(note);
	const { marks, place } =
		strokes === null ? { marks: letters(h, text ?? "", writingMs), place: {} } : { marks: drawing(h, strokes, writingMs), place: placeOf(strokes) };
	function wipeable(wiped: M) {
		return h.button
			.class("marks")
			.style(place)
			.attrs({ "aria-label": `Wipe away: ${text ?? "a drawing"}`, type: "button" })
			.on("click", wiped)
			.onMount(rubs().pipe(Mount.map(() => wiped)))
			.children(marks);
	}
	return h.div
		.key(`note-${id}`)
		.class("note", fresh && "fresh", goes && "goes")
		.style({
			"--ink": INK[by.colour],
			"--letters": `${longest}`,
			"--lines": `${lines}`,
			"--writing": `${goes ? 1100 : writingMs}ms`,
			"--x": `${x / 10}%`,
			"--y": `${y / 10}%`,
		})
		.children(
			wipes === undefined || goes ? h.div.class("marks").style(place).children(marks) : wipeable(wipes(id)),
			h.small.class("by").children(by.name),
			fresh && flying(h, by, "chalk"),
			goes && flying(h, wiper ?? JANITOR, "wiper"),
		);
}
