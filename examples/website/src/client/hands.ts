import type { Html } from "effect/ui/html";
import { creature } from "#client/creature.ts";
import { INK } from "#client/ink.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { Chalk, Face } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

interface Hand {
	readonly at: number;
	readonly holding: "chalk" | "wiper";
	readonly ink?: string;
	readonly left: string;
	readonly rests: string;
	readonly stays: boolean;
	readonly top: string;
	readonly who: typeof Face.Type;
}

function draws({ by, colour, id, liveAt, stage, strokes, x, y }: Note): Hand[] {
	if (strokes === null || (stage !== "drawing" && stage !== "live")) {
		return [];
	}
	const [toX, toY] = strokes.flat().at(-1) ?? [0, 0];
	const at = liveAt?.epochMilliseconds ?? Number.POSITIVE_INFINITY;
	const place = { left: `${(x + toX) / 10}%`, top: `calc(${y / 10}% + ${toY / 10}cqw)` };
	return [{ at, holding: "chalk", ink: INK[colour], rests: `${id} ${stage}`, stays: stage === "drawing", who: by, ...place }];
}

function wipes({ by, points, rubbedAt }: Rub): Hand[] {
	const at = rubbedAt.epochMilliseconds;
	const [x, y] = points.at(-1) ?? [0, 0];
	return [{ at, holding: "wiper", left: `${x / 10}%`, rests: `${at}`, stays: false, top: `${y / 10}cqw`, who: by }];
}

interface Watched {
	readonly isDrawn: (note: Note) => boolean;
	readonly notes: readonly Note[];
	readonly rubs: readonly Rub[];
}

// The creatures of other people where they draw or wipe right now. Each is one element, so it glides from one place to the next.
export function hands<M>(h: Html.H<M>, { isDrawn, notes, rubs }: Watched) {
	const latest = new Map<number, Hand>();
	for (const hand of [...notes.filter(isDrawn).flatMap(draws), ...rubs.flatMap(wipes)]) {
		if (hand.at >= (latest.get(hand.who.id)?.at ?? 0)) {
			latest.set(hand.who.id, hand);
		}
	}
	return [...latest.values()].map(({ holding, ink, left, rests, stays, top, who }) =>
		h.div
			.key(`hand-${who.id}`)
			.class("hand")
			.attr("aria-hidden", "true")
			.style({ ...(ink === undefined ? {} : { "--ink": ink }), insetBlockStart: top, insetInlineStart: left })
			.children(
				h.div
					.key(rests)
					.class(!stays && "rests")
					.children(creature(h, who, holding), h.span(who.name)),
			),
	);
}
