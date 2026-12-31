import type { Html } from "effect/ui/html";
import { creature, JANITOR } from "#client/creature.ts";
import { FLIGHT_MS, placeOf, viewBoxOf } from "#client/drawing.ts";
import { INK } from "#client/ink.ts";
import { letters } from "#client/letters.ts";
import { linesOf } from "#client/linesOf.ts";
import { pathsOf } from "#client/pathsOf.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { Chalk, Strokes } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export interface Showing<M> {
	readonly isFresh: (note: Note) => boolean;
	readonly openedAt: number;
	readonly replays?: boolean;
	readonly rubs: ReadonlyMap<number, readonly Rub[]>;
	readonly wipes?: ((note: { readonly id: number }) => M) | undefined;
}

const NONE: readonly Rub[] = [];

function sizeOf({ strokes, text }: Note) {
	if (text === null) {
		return { letters: 0, lines: 1, writingMs: Math.min(2600, 500 + (strokes?.flat().length ?? 0) * 16) };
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

// The janitor, and in the replay everybody, follows the line itself.
function following<M>(
	h: Html.H<M>,
	who: Parameters<typeof creature>[1],
	strokes: typeof Strokes.Type,
	holding: "chalk" | "wiper",
	writingMs: number,
) {
	const line = pathsOf(strokes).join("");
	const inHand = h.svg.attrs({ height: "72", overflow: "visible", width: "80", x: "-13", y: "-66" }).children(creature(h, who, holding));
	return h.div
		.key(`follows-${holding}`)
		.class("follows")
		.style({ ...placeOf(strokes), "--lasts": `${writingMs}ms`, "--starts": `${FLIGHT_MS}ms` })
		.children(
			h.svg
				.attrs({ "aria-hidden": "true", viewBox: viewBoxOf(strokes) })
				.children(h.g.style({ offsetPath: `path("${line}")` }).children(h.g(inHand))),
		);
}

function playing<M>(h: Html.H<M>, note: Note, how: { readonly fresh: boolean; readonly replays: boolean; readonly writingMs: number }) {
	const { by, stage, strokes } = note;
	if (stage === "swept") {
		return strokes === null ? flying(h, JANITOR, "wiper") : following(h, JANITOR, strokes, "wiper", how.writingMs);
	}
	if (!how.fresh) {
		return null;
	}
	if (strokes === null) {
		return flying(h, by, "chalk");
	}
	return how.replays ? following(h, by, strokes, "chalk", how.writingMs) : null;
}

// A saved note says everything that a window needs to show it and to play how it came and went. Lines are on the canvas, and words are text.
function marked<M>(h: Html.H<M>, note: Note, rubs: readonly Rub[], fresh: boolean, openedAt: number, replays: boolean, wipes: Showing<M>["wipes"]) {
	const { by, colour, id, stage, strokes, text, x, y } = note;
	const goes = stage === "swept";
	const { letters: longest, lines, writingMs: written } = sizeOf(note);
	const writingMs = goes ? written * 0.6 : written;
	return h.div
		.key(`note-${id}`)
		.class("note", fresh && "fresh", goes && "goes", stage === "wiped" && "wiped")
		.attr("data-note", `${id}`)
		.style({
			"--ink": INK[colour],
			"--letters": `${longest}`,
			"--lines": `${lines}`,
			"--writing": `${writingMs}ms`,
			"--x": `${x / 10}%`,
			"--y": `${y / 10}%`,
		})
		.children(
			strokes === null && h.div.class("marks").children(letters(h, note, { openedAt, rubs }, { starts: FLIGHT_MS, writingMs })),
			strokes === null && h.small.class("by").children(by.name),
			wipes !== undefined
				&& stage === "live"
				&& h.button
					.class("wipes")
					.attr("type", "button")
					.on("click", wipes({ id }))
					.children(`Wipe away: ${text ?? "a drawing"}`),
			playing(h, note, { fresh, replays, writingMs }),
		);
}

export function chalk<M>(h: Html.H<M>, note: Note, { isFresh, openedAt, replays = false, rubs, wipes }: Showing<M>) {
	const { stage, strokes, text } = note;
	const fresh = stage !== "swept" && isFresh(note);
	const isOnCanvas = strokes !== null && wipes === undefined && stage !== "swept" && !(fresh && replays);
	if ((strokes === null && text === null) || isOnCanvas) {
		return null;
	}
	return h.lazy(marked, note, strokes === null ? (rubs.get(note.id) ?? NONE) : NONE, fresh, openedAt, replays, wipes);
}
