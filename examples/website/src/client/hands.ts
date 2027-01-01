import type { Html } from "effect/ui/html";
import { creature, JANITOR } from "#client/creature/creature.ts";
import { TIPS } from "#client/creature/heldOf.ts";
import { wayOf } from "#client/distance.ts";
import { INK } from "#client/ink.ts";
import type { Tool } from "#client/tools/toolbox.ts";
import type { Chalk, COLOURS, Face, PARTS, Rubbed } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type & { readonly swept?: number };
type Rub = typeof Rubbed.Type;
type Point = readonly [number, number];

interface Hand {
	readonly colour?: (typeof COLOURS)[number];
	readonly holding: Tool;
	readonly key: number | string;
	readonly left?: number;
	readonly part: (typeof PARTS)[number];
	readonly points: readonly Point[];
	readonly rests: boolean;
	readonly sweeps?: boolean;
	readonly top?: number;
	readonly who: typeof Face.Type & { readonly isJanitor?: boolean };
}

interface Busy extends Hand {
	readonly at: number;
}

function draws({ by, colour, createdAt, id, part, stage, strokes, tool, x, y }: Note): Busy[] {
	if (strokes === null || (stage !== "drawing" && stage !== "live")) {
		return [];
	}
	const at = createdAt.epochMilliseconds;
	return [{ at, colour, holding: tool, key: id, left: x, part, points: strokes.flat(), rests: stage === "live", top: y, who: by }];
}

function wipes({ beganAt, by, key, part, points, tool }: Rub): Busy {
	return { at: beganAt.epochMilliseconds, holding: tool, key, part, points, rests: true, who: by };
}

interface Watched {
	readonly isDrawn: (note: Note) => boolean;
	readonly notes: readonly Note[];
	readonly rubs: readonly Rub[];
}

// Where the creatures of other people draw or wipe right now. Everybody has one, and it is at what they began last.
export function busyHands({ isDrawn, notes, rubs }: Watched): readonly Busy[] {
	const latest = new Map<number, Busy>();
	for (const each of [...notes.filter(isDrawn).flatMap(draws), ...rubs.map(wipes)]) {
		if (each.at > (latest.get(each.who.id)?.at ?? 0)) {
			latest.set(each.who.id, each);
		}
	}
	return [...latest.values()];
}

export function sweepingHands(notes: readonly Note[]): readonly Hand[] {
	return notes.flatMap(({ id, part, stage, strokes, swept = 0, x, y }) => {
		const isDone = stage === "swept";
		return strokes === null || (swept === 0 && !isDone)
			? []
			: [
					{
						holding: "wiper",
						key: id,
						left: x,
						part,
						points: strokes.slice(0, isDone ? undefined : swept).flat(),
						rests: isDone,
						sweeps: true,
						top: y,
						who: { ...JANITOR, id: -id },
					},
				];
	});
}

export function atTip<M>(h: Html.H<M>, who: Parameters<typeof creature>[1], holding: Tool) {
	const [x, y] = TIPS[holding];
	return h.svg
		.attrs({ height: "72", overflow: "visible", width: "80", x: `${-x}`, y: `${-y}` })
		.children(creature(h, who, { holding, how: "flies" }));
}

function onTheWay<M>(h: Html.H<M>, { holding, points, who }: Hand) {
	const line = `M${points.map((point) => point.join(" ")).join("L")}h0.1`;
	return h.g
		.class("way")
		.style({ "--way": `${wayOf(points)}px`, offsetPath: `path("${line}")` })
		.children(h.g(atTip(h, who, holding), h.svgText.attrs({ "text-anchor": "middle", x: "27", y: "-74" }).children(who.name)));
}

// The creature goes along the line at the pace at which the chalk appears. The line only grows at its end, so it never goes back.
export function hand<M>(h: Html.H<M>, one: Hand) {
	const { colour, key, left = 0, rests, sweeps, top = 0, who } = one;
	return h.div
		.key(`hand-${who.id}`)
		.class("hand", sweeps && "sweeping")
		.attr("aria-hidden", "true")
		.style({ ...(colour === undefined ? {} : { "--ink": INK[colour] }), insetBlockStart: `${top / 10}%`, insetInlineStart: `${left / 10}%` })
		.children(
			h.div
				.key(`${key}`)
				.class(rests && "rests")
				.children(h.svg.class("reach").attrs({ overflow: "visible", viewBox: "0 0 1000 1" }).children(onTheWay(h, one))),
		);
}
