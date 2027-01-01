import type { Html } from "effect/ui/html";
import type { LiveNote } from "#client/BoardData.ts";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { creature, JANITOR, type VisitorOrJanitor } from "#client/creature/creature.ts";
import { TOOL_TIPS } from "#client/creature/ToolShapes.ts";
import { pathLength } from "#client/pathMath.ts";
import type { Tool } from "#client/tools/toolbox.ts";
import type { COLOURS, SavedWiperPath, SHEETS } from "#modules/chalk/shapes.ts";

interface MovingCreature {
	readonly colour?: (typeof COLOURS)[number];
	readonly creature: VisitorOrJanitor & { readonly id: number };
	readonly id: number | string;
	readonly isResting: boolean;
	readonly isSweeping?: boolean;
	readonly points: readonly (readonly [number, number])[];
	readonly sheet: (typeof SHEETS)[number];
	readonly tool: Tool;
	readonly x?: number;
	readonly y?: number;
}

// A note is a text or a drawn line. Only a line has pieces, and it gets a creature while it is drawn and when it is finished ("live"), not once it is
// wiped or removed.
function creatureOfLine(note: LiveNote) {
	const isFinished = note.stage === "live";
	const isVisible = isFinished || note.stage === "drawing";
	return note.pieces === null || !isVisible ? [] : [{ ...note, beganAt: note.createdAt, isResting: isFinished, points: note.pieces.flat() }];
}

export function latestCreatures(notes: readonly LiveNote[], wiperPaths: readonly (typeof SavedWiperPath.Type)[]): readonly MovingCreature[] {
	const wiping = wiperPaths.map((path) => ({ ...path, id: path.key, isResting: true }));
	const oldestFirst = [...notes.flatMap(creatureOfLine), ...wiping].toSorted(
		(first, second) => first.beganAt.epochMilliseconds - second.beganAt.epochMilliseconds,
	);
	return [...new Map(oldestFirst.map((moving) => [moving.creature.id, moving])).values()];
}

export function sweepingJanitors(notes: readonly LiveNote[]): readonly MovingCreature[] {
	return notes.flatMap((note) => {
		const { id, pieces, stage, sweptPieces = 0 } = note;
		const isSwept = stage === "swept";
		if (pieces === null || (sweptPieces === 0 && !isSwept)) {
			return [];
		}
		const points = (isSwept ? pieces : pieces.slice(0, sweptPieces)).flat();
		return [{ ...note, creature: { ...JANITOR, id: -id }, isResting: isSwept, isSweeping: true, points, tool: "wiper" }];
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
	const { colour, isResting, id, isSweeping, x = 0, y = 0 } = moving;
	return h.div
		.key(`creature-${moving.creature.id}`)
		.class("moving-creature", isSweeping && "is-sweeping")
		.attr("aria-hidden", "true")
		.style({
			...(colour === undefined ? {} : { "--chalk-colour": CHALK_COLOURS[colour] }),
			insetBlockStart: `${y / 10}%`,
			insetInlineStart: `${x / 10}%`,
		})
		.children(
			h.div
				.key(`${id}`)
				.class(isResting && "is-resting")
				.children(h.svg.class("path-area").attrs({ overflow: "visible", viewBox: "0 0 1000 1" }).children(creatureOnPath(h, moving))),
		);
}
