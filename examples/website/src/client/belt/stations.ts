import type { Html } from "effect/ui/html";
import { glyph } from "#client/belt/glyph.ts";
import { INK } from "#client/ink.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;
type Moment = Note["liveAt"];

function between(from: Moment | undefined, to: Moment | undefined) {
	return from && to ? `${Math.max(0, to.epochMilliseconds - from.epochMilliseconds)} ms` : undefined;
}

function clockOf(seconds: number) {
	return `${Math.floor(seconds / 60)}:${`${seconds % 60}`.padStart(2, "0")}`;
}

export function stationsFor(
	notes: readonly Note[],
	nextInSeconds: number | undefined,
): readonly { name: string; stage: Note["stage"]; value?: string }[] {
	const live = notes.filter(({ stage }) => stage === "live").length;
	return [
		{ name: "Drawing", stage: "drawing" },
		{ name: "Queue", stage: "waiting" },
		{ name: "Check", stage: "checking" },
		{ name: "On the page", stage: "live", value: `${live}` },
		{ name: "Janitor", stage: "swept", value: nextInSeconds === undefined ? "after 15 min" : `next in ${clockOf(nextInSeconds)}` },
	];
}

// What is on its way to the page. A line grows here. Words go through the queue and the check, slower than their jobs, so that somebody can follow.
export function passes<M>(h: Html.H<M>, notes: readonly Note[], isNew: (note: Note) => boolean) {
	const lines = notes.filter(({ stage }) => stage === "drawing");
	const checked = notes.find(({ checkedAt, liveAt }) => checkedAt !== null && liveAt !== null);
	const words = notes.filter((note) => note.stage !== "drawing" && note.strokes === null && isNew(note));
	return h.ol
		.key("passes")
		.class("passes")
		.children(
			h.li.key("queue").class("gate", "waiting").children(between(checked?.createdAt, checked?.checkedAt)),
			h.li.key("check").class("gate", "checking").children(between(checked?.checkedAt, checked?.liveAt)),
			lines.map((note, index) =>
				h.li
					.key(`${note.id}`)
					.class("line")
					.style({ "--ink": INK[note.colour], "--place": `${index}` })
					.children(glyph(h, note)),
			),
			words.map(({ colour, id, stage, strokes, text }) =>
				h.li
					.key(`${id}`)
					.class("word", stage === "refused" && "refused")
					.style({ "--ink": INK[colour] })
					.children(glyph(h, { strokes, text })),
			),
		);
}
