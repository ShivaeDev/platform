import type { Html } from "effect/ui/html";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { chalkLetters } from "#client/chalkLetters.ts";
import { creature, JANITOR, type NamedCreature } from "#client/creature/creature.ts";
import { CREATURE_FLIGHT_MS, linePosition, lineViewBox, lineWritingMs } from "#client/lineAnimation.ts";
import { creatureAtToolTip } from "#client/movingCreature.ts";
import { pieceSvgPaths } from "#client/pieceSvgPaths.ts";
import type { Tool } from "#client/tools/toolbox.ts";
import type { ShownWiperPath } from "#client/wiperPathsByNote.ts";
import { wrapText } from "#client/wrapText.ts";
import type { Pieces, PublicNote } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type;

export interface NoteDisplay<M> {
	readonly isFresh: (note: Note) => boolean;
	readonly isReplay?: boolean;
	readonly onWipe?: ((note: { readonly id: number }) => M) | undefined;
	readonly openedAtMs: number;
	readonly wiperPathsByNote: ReadonlyMap<number, readonly ShownWiperPath[]>;
}

const NO_WIPER_PATHS: readonly ShownWiperPath[] = [];
const SWEEPING_PER_WRITING_TIME = 0.6;

function textSize(text: string | null) {
	const lines = wrapText(text ?? "");
	return { letterCount: Math.max(...lines.map((line) => line.length)), lineCount: lines.length };
}

function writingDurationMs({ pieces, text }: Note) {
	return text === null ? lineWritingMs(pieces?.flat().length ?? 0) : 300 + text.length * 55;
}

function flyingCreature<M>(h: Html.H<M>, visitor: NamedCreature, holding: Tool) {
	return h.div
		.key(holding)
		.class("writing-creature")
		.attr("aria-hidden", "true")
		.children(h.div.children(h.div.class("creature-over-text").children(creature(h, visitor, { holding, pose: "flying" }), h.span(visitor.name))));
}

function creatureAlongLine<M>(h: Html.H<M>, { creature: visitor, tool }: Note, pieces: typeof Pieces.Type, writingMs: number) {
	const line = pieceSvgPaths(pieces).join("");
	return h.div
		.key(`follows-${tool}`)
		.class("line-following-creature")
		.style({ ...linePosition(pieces), "--line-duration": `${writingMs}ms`, "--start-delay": `${CREATURE_FLIGHT_MS}ms` })
		.children(
			h.svg
				.attrs({ "aria-hidden": "true", viewBox: lineViewBox(pieces) })
				.children(h.g.style({ offsetPath: `path("${line}")` }).children(h.g(creatureAtToolTip(h, visitor, tool)))),
		);
}

function creatureAtNote<M>(h: Html.H<M>, note: Note, isFresh: boolean, isReplay: boolean, writingMs: number) {
	const { pieces, stage } = note;
	if (pieces === null) {
		const writer = isFresh && flyingCreature(h, note.creature, "chalk");
		return stage === "swept" ? flyingCreature(h, JANITOR, "wiper") : writer;
	}
	return stage !== "swept" && isFresh && isReplay && creatureAlongLine(h, note, pieces, writingMs);
}

function noteElement<M>(
	h: Html.H<M>,
	note: Note,
	wiperPaths: readonly ShownWiperPath[],
	isFresh: boolean,
	openedAtMs: number,
	isReplay: boolean,
	onWipe: NoteDisplay<M>["onWipe"],
) {
	const { colour, id, stage, pieces, text, x, y } = note;
	const isText = pieces === null;
	const isSwept = stage === "swept";
	const { letterCount, lineCount } = isText ? textSize(text) : { letterCount: 0, lineCount: 1 };
	const writingMs = writingDurationMs(note) * (isSwept ? SWEEPING_PER_WRITING_TIME : 1);
	return h.div
		.key(`note-${id}`)
		.class("note", isFresh && "is-fresh", isSwept && "is-swept", stage === "wiped" && "is-wiped")
		.attr("data-note", `${id}`)
		.style({
			"--chalk-colour": CHALK_COLOURS[colour],
			"--letter-count": `${letterCount}`,
			"--line-count": `${lineCount}`,
			"--writing-duration": `${writingMs}ms`,
			"--x": `${x / 10}%`,
			"--y": `${y / 10}%`,
		})
		.children(
			isText && h.div.class("note-text").children(chalkLetters(h, note, { openedAtMs, wiperPaths }, { startDelayMs: CREATURE_FLIGHT_MS, writingMs })),
			isText && h.small.class("note-author").children(note.creature.name),
			onWipe !== undefined
				&& stage === "live"
				&& h.button
					.class("wipe-button")
					.attr("type", "button")
					.on("click", onWipe({ id }))
					.children(`Wipe away: ${text ?? "a drawing"}`),
			creatureAtNote(h, note, isFresh, isReplay, writingMs),
		);
}

// One note on a sheet of the chalkboard: its text, who wrote it, and the creature that writes it or sweeps it away. Drawn lines are painted on a
// canvas. They get an element here only for the button that wipes them without a mouse, and for the creature that draws them again in the replay.
export function noteView<M>(h: Html.H<M>, note: Note, { isFresh, openedAtMs, isReplay = false, wiperPathsByNote, onWipe }: NoteDisplay<M>) {
	const { stage, pieces, text } = note;
	const isNew = stage !== "swept" && isFresh(note);
	const isOnlyOnCanvas = pieces !== null && onWipe === undefined && !(isNew && isReplay);
	const isHiddenText = pieces === null && text === null;
	if (isOnlyOnCanvas || isHiddenText) {
		return null;
	}
	const pathsOverText = pieces === null ? wiperPathsByNote.get(note.id) : undefined;
	return h.lazy(noteElement, note, pathsOverText ?? NO_WIPER_PATHS, isNew, openedAtMs, isReplay, onWipe);
}
