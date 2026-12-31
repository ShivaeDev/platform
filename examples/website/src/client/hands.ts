import type { Html } from "effect/ui/html";
import { creature } from "#client/creature.ts";
import { INK } from "#client/ink.ts";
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

function draws(note: Note): Hand[] {
	const { by, liveAt, stage, strokes } = note;
	if (strokes === null || (stage !== "drawing" && stage !== "live")) {
		return [];
	}
	const [x, y] = strokes.flat().at(-1) ?? [0, 0];
	const at = liveAt?.epochMilliseconds ?? Number.POSITIVE_INFINITY;
	return [{ at, holding: "chalk", left: `${x / 10}cqw`, note, rests: `${note.id} ${stage}`, top: `${y / 10}cqw`, who: by }];
}

function wipes(note: Note): Hand[] {
	const { rubs, strokes, wipedAt, wiper } = note;
	const last = rubs.at(-1)?.points.at(-1);
	if (wiper === null || wipedAt === null || last === undefined) {
		return [];
	}
	const [x, y] = last;
	const place = strokes === null ? { left: `${x / 100}em`, top: `${y / 100}em` } : { left: `${x / 10}cqw`, top: `${y / 10}cqw` };
	return [{ at: wipedAt.epochMilliseconds, holding: "wiper", note, rests: `${note.id} ${wipedAt.epochMilliseconds}`, who: wiper, ...place }];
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
