import type { Html } from "effect/ui/html";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { creature, JANITOR, type VisitorOrJanitor } from "#client/creature/creature.ts";
import { TOOL_TIPS } from "#client/creature/toolShapes.ts";
import { pathLength } from "#client/pathMath.ts";
import type { Tool } from "#client/tools/toolbox.ts";
import type { COLOURS, PublicCreature, PublicNote, SavedWiperPath, SHEETS } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type & { readonly sweptPieces?: number };
type WiperPath = typeof SavedWiperPath.Type;

interface MovingCreature {
	readonly colour?: (typeof COLOURS)[number];
	readonly creature: typeof PublicCreature.Type & { readonly isJanitor?: boolean };
	readonly isResting: boolean;
	readonly isSweeping?: boolean;
	readonly left?: number;
	readonly pathKey: number | string;
	readonly points: readonly (readonly [number, number])[];
	readonly sheet: (typeof SHEETS)[number];
	readonly tool: Tool;
	readonly top?: number;
}

interface BusyCreature extends MovingCreature {
	readonly beganAtMs: number;
}

// A note is a text or a drawn line. Only a line has pieces, and it gets a creature while it is drawn and when it is finished ("live"), not once it is
// wiped or removed.
function drawingCreatures(note: Note): BusyCreature[] {
	const { colour, createdAt, id, pieces, sheet, stage, tool, x, y } = note;
	const isText = pieces === null;
	const isFinished = stage === "live";
	if (isText || !(isFinished || stage === "drawing")) {
		return [];
	}
	return [
		{
			beganAtMs: createdAt.epochMilliseconds,
			colour,
			creature: note.creature,
			isResting: isFinished,
			left: x,
			pathKey: id,
			points: pieces.flat(),
			sheet,
			tool,
			top: y,
		},
	];
}

function wipingCreature(path: WiperPath): BusyCreature {
	const { beganAt, key, points, sheet, tool } = path;
	return { beganAtMs: beganAt.epochMilliseconds, creature: path.creature, isResting: true, pathKey: key, points, sheet, tool };
}

interface RecentChalk {
	readonly isFresh: (note: Note) => boolean;
	readonly notes: readonly Note[];
	readonly wiperPaths: readonly WiperPath[];
}

export function latestCreatures({ isFresh, notes, wiperPaths }: RecentChalk): readonly BusyCreature[] {
	const latestById = new Map<number, BusyCreature>();
	for (const busy of [...notes.filter(isFresh).flatMap(drawingCreatures), ...wiperPaths.map(wipingCreature)]) {
		const latest = latestById.get(busy.creature.id);
		if (latest === undefined || busy.beganAtMs > latest.beganAtMs) {
			latestById.set(busy.creature.id, busy);
		}
	}
	return [...latestById.values()];
}

export function sweepingJanitors(notes: readonly Note[]): readonly MovingCreature[] {
	return notes.flatMap(({ id, pieces, sheet, stage, sweptPieces = 0, x, y }) => {
		const isSwept = stage === "swept";
		if (pieces === null || (sweptPieces === 0 && !isSwept)) {
			return [];
		}
		const janitorId = -id;
		return [
			{
				creature: { ...JANITOR, id: janitorId },
				isResting: isSwept,
				isSweeping: true,
				left: x,
				pathKey: id,
				points: (isSwept ? pieces : pieces.slice(0, sweptPieces)).flat(),
				sheet,
				tool: "wiper",
				top: y,
			},
		];
	});
}

export function creatureAtToolTip<M>(h: Html.H<M>, look: VisitorOrJanitor, tool: Tool) {
	const [tipX, tipY] = TOOL_TIPS[tool];
	return h.svg
		.attrs({ height: "72", overflow: "visible", width: "80", x: `${-tipX}`, y: `${-tipY}` })
		.children(creature(h, look, { holding: tool, pose: "flying" }));
}

function creatureOnPath<M>(h: Html.H<M>, moving: MovingCreature) {
	const { points, tool } = moving;
	const tinySegmentForSinglePoint = "h0.1";
	const path = `M${points.map((point) => point.join(" ")).join("L")}${tinySegmentForSinglePoint}`;
	const nameLabel = h.svgText.attrs({ "text-anchor": "middle", x: "27", y: "-74" }).children(moving.creature.name);
	return h.g
		.class("path-follower")
		.style({ "--path-length": `${pathLength(points)}px`, offsetPath: `path("${path}")` })
		.children(h.g(creatureAtToolTip(h, moving.creature, tool), nameLabel));
}

// The creature of a visitor who draws or wipes on a sheet, or the janitor, who sweeps chalk away 15 minutes after it was drawn. It flies along its
// points, which are in thousandths of the sheet's width. New points only make its path longer, and creature.css then moves it on to the new end at
// the pace at which the chalk appears.
export function movingCreature<M>(h: Html.H<M>, moving: MovingCreature) {
	const { colour, isResting, isSweeping, left = 0, pathKey, top = 0 } = moving;
	return h.div
		.key(`creature-${moving.creature.id}`)
		.class("moving-creature", isSweeping && "is-sweeping")
		.attr("aria-hidden", "true")
		.style({
			...(colour === undefined ? {} : { "--chalk-colour": CHALK_COLOURS[colour] }),
			insetBlockStart: `${top / 10}%`,
			insetInlineStart: `${left / 10}%`,
		})
		.children(
			h.div
				.key(`${pathKey}`)
				.class(isResting && "is-resting")
				.children(h.svg.class("path-area").attrs({ overflow: "visible", viewBox: "0 0 1000 1" }).children(creatureOnPath(h, moving))),
		);
}
