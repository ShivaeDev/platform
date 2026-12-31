import type { Html } from "effect/ui/html";
import { creature, JANITOR } from "#client/creature.ts";
import { drawing, FLIGHT_MS, placeOf, viewBoxOf } from "#client/drawing.ts";
import { INK } from "#client/ink.ts";
import { letters } from "#client/letters.ts";
import { pathsOf } from "#client/pathsOf.ts";
import { linesOf } from "#modules/chalk/marks.ts";
import type { Chalk, Strokes } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export interface Showing<M> {
	readonly isFresh: (note: Note) => boolean;
	readonly replays?: boolean;
	readonly wipes?: ((note: Note) => M) | undefined;
}

function sizeOf({ strokes, text }: Note) {
	if (text === null) {
		return { letters: 0, lines: 3, writingMs: Math.min(2600, 500 + (strokes?.flat().length ?? 0) * 16) };
	}
	const lines = linesOf(text);
	return { letters: Math.max(...lines.map(({ words }) => words.length)), lines: lines.length, writingMs: 300 + text.length * 55 };
}

function flying<M>(h: Html.H<M>, who: Parameters<typeof creature>[1], holding: "chalk" | "wiper") {
	return h.div
		.key(holding)
		.class("flier")
		.attr("aria-hidden", "true")
		.children(h.div.children(h.div.class("hovers").children(creature(h, who, holding), h.span(who.name))));
}

// In the replay the creature follows the line that it draws.
function following<M>(h: Html.H<M>, { by }: Note, strokes: typeof Strokes.Type, writingMs: number) {
	const line = pathsOf(strokes, []).join("");
	return h.div
		.key("follows")
		.class("follows")
		.style({ ...placeOf(strokes), "--lasts": `${writingMs}ms`, "--starts": `${FLIGHT_MS}ms` })
		.children(
			h.svg
				.attrs({ "aria-hidden": "true", viewBox: viewBoxOf(strokes) })
				.children(h.g.style({ offsetPath: `path("${line}")` }).children(creature(h, by, "chalk"))),
		);
}

function playing<M>(h: Html.H<M>, note: Note, how: { readonly fresh: boolean; readonly replays: boolean; readonly writingMs: number }) {
	const { by, stage, strokes } = note;
	if (stage === "swept") {
		return flying(h, JANITOR, "wiper");
	}
	if (!how.fresh) {
		return null;
	}
	if (strokes === null) {
		return flying(h, by, "chalk");
	}
	return how.replays ? following(h, note, strokes, how.writingMs) : null;
}

// A saved note says everything that a window needs to show it and to play how it came and went. All of it is CSS.
export function chalk<M>(h: Html.H<M>, note: Note, { isFresh, replays = false, wipes }: Showing<M>) {
	const { by, colour, gone, id, stage, strokes, text, x, y } = note;
	if (strokes === null && text === null) {
		return null;
	}
	const goes = stage === "swept";
	const fresh = !goes && isFresh(note);
	const { letters: longest, lines, writingMs } = sizeOf(note);
	const marks =
		strokes === null ? letters(h, text ?? "", gone, writingMs) : drawing(h, strokes, gone, replays ? { starts: FLIGHT_MS, writingMs } : undefined);
	return h.div
		.key(`note-${id}`)
		.class("note", fresh && "fresh", goes && "goes")
		.attr("data-note", `${id}`)
		.style({
			"--ink": INK[colour],
			"--letters": `${longest}`,
			"--lines": `${lines}`,
			"--writing": `${goes ? 1100 : writingMs}ms`,
			"--x": `${x / 10}%`,
			"--y": `${y / 10}%`,
		})
		.children(
			h.div
				.class("marks")
				.style(strokes === null ? {} : placeOf(strokes))
				.children(marks),
			h.small.class("by").children(by.name),
			wipes !== undefined
				&& stage === "live"
				&& h.button
					.class("wipes")
					.attr("type", "button")
					.on("click", wipes(note))
					.children(`Wipe away: ${text ?? "a drawing"}`),
			playing(h, note, { fresh, replays, writingMs }),
		);
}
