import type { Html } from "effect/ui/html";
import { glyph } from "#client/belt/glyph.ts";
import { rowsFor } from "#client/belt/rowsFor.ts";
import { slotsOf } from "#client/belt/slotsOf.ts";
import { INK } from "#client/ink.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

// How many times as wide as high the shelf is, on a computer and on a phone.
const WIDE = 8;
const NARROW = 4;

function item<M>(h: Html.H<M>, note: Note, slot: number, isNew: boolean) {
	const { by, colour, stage, strokes } = note;
	return h.li
		.key(`${note.id}`)
		.class(stage === "wiped" && "wiped", isNew && "new", strokes === null && "typed")
		.attr("title", `${by.name}’s ${strokes === null ? "words" : "line"}`)
		.style({ "--ink": INK[colour], "--slot": `${slot}` })
		.children(glyph(h, note));
}

// The newest stands on the left. Only the shelf moves when one comes, so hundreds of marks cost no more than one.
export function shelf<M>(h: Html.H<M>, notes: readonly Note[], isNew: (note: Note) => boolean) {
	const there = notes.filter(({ stage }) => stage === "live" || stage === "wiped");
	const slots = slotsOf(there);
	const taken = [...slots.values()];
	return h.div
		.key("shelf")
		.class("shelf")
		.style({
			"--first": `${Math.min(...taken, Number.MAX_SAFE_INTEGER)}`,
			"--last": `${Math.max(...taken, 0)}`,
			"--narrow": `${rowsFor(taken, NARROW)}`,
			"--wide": `${rowsFor(taken, WIDE)}`,
		})
		.children(h.ol.class("places").children(there.map((note) => h.lazy(item, note, slots.get(note.id) ?? 0, isNew(note)))));
}
