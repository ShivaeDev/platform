import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { latestCreatures, movingCreature, sweepingJanitors } from "#client/movingCreature.ts";
import { type NoteDisplay, noteView } from "#client/noteView.ts";
import { marksFromNotes } from "#client/painting/marks.ts";
import { paintChalk } from "#client/painting/paintChalk.ts";
import { sheetFrame } from "#client/sheetFrame.ts";
import type { ShownWiperPath } from "#client/wiperPathsByNote.ts";
import type { PublicNote, SavedWiperPath, SHEETS } from "#modules/chalk/shapes.ts";

type Sheet = (typeof SHEETS)[number];

export interface BoardChalk<M> extends NoteDisplay<M> {
	readonly newWiperPaths?: readonly (typeof SavedWiperPath.Type)[];
	readonly notes: readonly (typeof PublicNote.Type)[];
	readonly wiperPaths: readonly ShownWiperPath[];
}

// Returns a function that draws the chalk of one sheet, a region of the page, to lie over the page's own content there. At the bottom is a canvas
// with the drawn lines, less what the paths of the wiper, the eraser, took from them. Above it are the texts, the creatures at work, and the drawing
// layer that takes the visitor's own chalk. A creature is the flying avatar of a visitor who draws or wipes, or the janitor, the job that removes old
// chalk. Only chalk that is fresh, newer than the page was when it opened at `openedAtMs`, gets one. When `isReplay` is set the page shows the last
// day again, and each note then brings its creature itself.
export function sheetRenderer<M, R = never>(h: Html.H<M>, boardChalk: BoardChalk<M>, drawingLayerOn: (sheet: Sheet) => View.Content<M, R> | false) {
	const { isFresh, newWiperPaths = [], notes, openedAtMs, isReplay = false, wiperPaths } = boardChalk;
	const creaturesOfVisitors = isReplay ? [] : latestCreatures({ isFresh, notes, wiperPaths: newWiperPaths });
	const creatures = [...creaturesOfVisitors, ...sweepingJanitors(notes)];
	return (sheet: Sheet) => {
		const notesHere = notes.filter((note) => note.sheet === sheet);
		const wiperPathsHere = wiperPaths.filter((path) => path.sheet === sheet);
		const marks = marksFromNotes({ isFresh, isReplay, notes: notesHere, openedAtMs, wiperPaths: wiperPathsHere });
		return sheetFrame(h, sheet)
			.key(sheet)
			.class("chalk-sheet")
			.attr("data-sheet", sheet)
			.children(
				h.canvas.key("lines").class("line-canvas").attr("aria-hidden", "true").onMount(paintChalk({ marks })),
				notesHere.map((note) => noteView(h, note, boardChalk)),
				creatures.filter((creature) => creature.sheet === sheet).map((creature) => movingCreature(h, creature)),
				drawingLayerOn(sheet),
			);
	};
}
