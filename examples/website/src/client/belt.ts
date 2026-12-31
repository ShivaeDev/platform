import type { Html } from "effect/ui/html";
import { type Crate, cratesOf } from "#client/cratesOf.ts";
import { creature } from "#client/creature/creature.ts";
import { INK } from "#client/ink.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export interface Belt {
	readonly isNew: (note: Note) => boolean;
	readonly notes: readonly Note[];
	readonly openedAt: number;
}

const SLOTS = 5;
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
		{ name: "On the page", stage: "live", value: `${live}` },
		{ name: "Janitor", stage: "swept", value: "after 15 min" },
	];
}

function crate<M>(h: Html.H<M>, { count, key, note, oldest, slot, stage }: Crate, { isNew, openedAt }: Pick<Belt, "isNew" | "openedAt">) {
	const { by, colour, strokes } = note;
	const says = `${by.name}’s ${count > 1 ? `${count} drawings` : "note"} ${WORDS[stage]}`;
	const age = Math.max(0, Math.round((openedAt - oldest.epochMilliseconds) / 1000));
	return h.li
		.key(key)
		.class("crate", stage, strokes === null && stage !== "drawing" && isNew(note) && "travels")
		.style({ "--age": `-${age}s`, "--ink": INK[colour], "--slot": `${slot}` })
		.attr("title", says)
		.children(creature(h, by, { how: "still" }), count > 1 && h.b(`${count}`), h.i, h.span.class("kit-hidden").children(says));
}

// The real way takes milliseconds, which the stations tell, so a crate goes slower than its job and waits at each station for a moment.
export function belt<M>(h: Html.H<M>, { isNew, notes, openedAt }: Belt) {
	const crates = cratesOf(notes);
	const more = crates.filter(({ slot, stage }) => stage === "live" && slot >= SLOTS).length;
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
				crates.filter(({ slot }) => slot < SLOTS).map((one) => crate(h, one, { isNew, openedAt })),
				more > 0 && h.li.key("more").class("more").children(`+${more}`),
			),
		);
}
