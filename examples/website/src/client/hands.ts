import type { Html } from "effect/ui/html";
import { creature } from "#client/creature.ts";
import { INK } from "#client/ink.ts";
import { linesOf } from "#modules/chalk/marks.ts";
import type { Chalk, Face } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

interface Hand {
	readonly at: number;
	readonly holding: "chalk" | "wiper";
	readonly left: string;
	readonly note: Note;
	readonly rests: string;
	readonly top: string;
	readonly who: typeof Face.Type;
}

function placeIn({ strokes, text }: Note, index: number) {
	const point = strokes?.flat()[index];
	if (point !== undefined) {
		return { left: `${point[0] / 10}cqw`, top: `${point[1] / 10}cqw` };
	}
	const lines = linesOf(text ?? "");
	const row = Math.max(
		0,
		lines.findLastIndex(({ at }) => at <= index),
	);
	return { left: `${(index - (lines[row]?.at ?? 0)) * 0.42}em`, top: `${row + 0.5}em` };
}

function draws(note: Note): Hand[] {
	const { by, liveAt, stage, strokes } = note;
	if (strokes === null || (stage !== "drawing" && stage !== "live")) {
		return [];
	}
	const at = liveAt?.epochMilliseconds ?? Number.POSITIVE_INFINITY;
	return [{ at, holding: "chalk", note, rests: `${note.id} ${stage}`, who: by, ...placeIn(note, strokes.flat().length - 1) }];
}

function wipes(note: Note): Hand[] {
	const { gone, wipedAt, wiper } = note;
	const last = gone.at(-1);
	if (wiper === null || wipedAt === null || last === undefined) {
		return [];
	}
	return [{ at: wipedAt.epochMilliseconds, holding: "wiper", note, rests: `${note.id} ${gone.length}`, who: wiper, ...placeIn(note, last) }];
}

interface Watched {
	readonly isDrawn: (note: Note) => boolean;
	readonly isWiped: (note: Note) => boolean;
	readonly notes: readonly Note[];
}

// The creatures of other people where they draw or wipe right now. Each is one element, so it glides from one place to the next.
export function hands<M>(h: Html.H<M>, { isDrawn, isWiped, notes }: Watched) {
	const latest = new Map<number, Hand>();
	for (const hand of notes.flatMap((note) => [...(isDrawn(note) ? draws(note) : []), ...(isWiped(note) ? wipes(note) : [])])) {
		if (hand.at >= (latest.get(hand.who.id)?.at ?? 0)) {
			latest.set(hand.who.id, hand);
		}
	}
	return [...latest.values()].map(({ holding, left, note, rests, top, who }) =>
		h.div
			.key(`hand-${who.id}`)
			.class("hand")
			.attr("aria-hidden", "true")
			.style({ "--ink": INK[note.colour], insetBlockStart: `calc(${note.y / 10}% + ${top})`, insetInlineStart: `calc(${note.x / 10}% + ${left})` })
			.children(
				h.div
					.key(rests)
					.class(note.stage !== "drawing" && "rests")
					.children(creature(h, who, holding), h.span(who.name)),
			),
	);
}
