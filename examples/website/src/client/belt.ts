import type { Html } from "effect/ui/html";
import { creature } from "#client/creature.ts";
import { INK } from "#client/ink.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export interface Belt {
	readonly isNew: (note: Note) => boolean;
	readonly notes: readonly Note[];
	readonly openedAt: number;
}

const WORDS = {
	checking: "is read by the check",
	drawing: "is being drawn",
	live: "waits for the janitor",
	refused: "was refused",
	swept: "was swept away",
	waiting: "waits in PostgreSQL",
	wiped: "was wiped away",
};

type Moment = Note["liveAt"];

function between(from: Moment | undefined, to: Moment | undefined) {
	return from && to ? `${Math.max(0, to.epochMilliseconds - from.epochMilliseconds)} ms` : undefined;
}

function stationsFor(notes: readonly Note[]) {
	const drawn = notes.filter(({ stage }) => stage === "drawing");
	const pieces = drawn.reduce((sum, { strokes }) => sum + (strokes?.length ?? 0), 0);
	const checked = notes.find(({ checkedAt, liveAt }) => checkedAt !== null && liveAt !== null);
	const live = notes.filter(({ stage }) => stage === "live").length;
	return [
		{ name: "Drawing", stage: "drawing", value: pieces === 0 ? undefined : `${pieces} saves` },
		{ name: "Queue", stage: "waiting", value: between(checked?.createdAt, checked?.checkedAt) },
		{ name: "Check", stage: "checking", value: between(checked?.checkedAt, checked?.liveAt) },
		{ name: "On everybody’s page", stage: "live", value: `${live}` },
		{ name: "Janitor", stage: "swept", value: "after 15 min" },
	];
}

// Each note is one crate, and the stage in its row says where it stands. The real way takes milliseconds, which the stations tell, so a new
// crate goes slower than its job.
export function belt<M>(h: Html.H<M>, { isNew, notes, openedAt }: Belt) {
	return h.section
		.class("belt")
		.attr("aria-label", "Jobs at work")
		.children(
			h.div.class("stations").children(
				stationsFor(notes).map(({ name, stage, value }) =>
					h.span
						.key(stage)
						.class(stage)
						.children(name, value !== undefined && h.b(value)),
				),
			),
			h.ol.class("track").children(
				notes.slice(0, 14).map((note) => {
					const { by, colour, createdAt, id, stage } = note;
					const says = `${by.name}’s note ${WORDS[stage]}`;
					return h.li
						.key(`${id}`)
						.class("crate", stage, note.strokes === null && stage !== "drawing" && isNew(note) && "travels")
						.style({ "--age": `-${Math.max(0, Math.round((openedAt - createdAt.epochMilliseconds) / 1000))}s`, "--ink": INK[colour] })
						.attr("title", says)
						.children(creature(h, by, "nothing"), h.span.class("kit-hidden").children(says));
				}),
			),
		);
}
