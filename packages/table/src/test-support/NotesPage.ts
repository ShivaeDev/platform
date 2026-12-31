import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Table } from "#Table.ts";

const Note = Schema.Struct({
	id: Schema.String,
	kind: Schema.Literals(["idea", "list"]),
	title: Schema.String,
	words: Schema.NullOr(Schema.Number),
});
const Message = UiSchema.TaggedEnum({
	Arrived: { note: Note },
	Chose: { ids: Schema.Array(Schema.String) },
	Counted: { id: Schema.String, words: Schema.Number },
	Kept: { ids: Schema.Array(Schema.String) },
});

const NOTES: readonly (typeof Note.Type)[] = [
	{ id: "milk", kind: "list", title: "Shopping for note 10", words: 30 },
	{ id: "knee", kind: "idea", title: "Shopping for note 9", words: null },
	{ id: "trip", kind: "idea", title: "Packing for the trip", words: 200 },
	{ id: "cats", kind: "list", title: "Names for cats", words: 9 },
];

export const NotesPage = Html.component({
	message: Message,
	model: Schema.Struct({ chosen: Schema.Array(Schema.String), notes: Schema.Array(Note) }),
	name: "NotesPage",
}).make({
	init: () => ({ chosen: [], notes: NOTES }),
	update: {
		Arrived: ($, { note }) => $.evolve({ notes: (notes) => [...notes, note] }),
		Chose: ($, { ids }) => $.evolve({ chosen: ids }),
		Counted: ($, { id, words }) => $.evolve({ notes: (notes) => notes.map((note) => (note.id === id ? { ...note, words } : note)) }),
		Kept: ($, { ids }) => $.evolve({ notes: (notes) => notes.filter(({ id }) => ids.includes(id)) }),
	},
	view: (h, { chosen, notes }) => {
		const happens = [
			["Somebody adds a note", Message.Arrived({ note: { id: "tent", kind: "idea", title: "A better tent", words: 50 } })],
			["The knee note is counted", Message.Counted({ id: "knee", words: 500 })],
			["The shopping list is deleted", Message.Kept({ ids: ["knee", "trip", "cats"] })],
			["All notes are deleted", Message.Kept({ ids: [] })],
		] as const;
		return h.main(
			happens.map(([name, message]) => h.button.key(name).attr("type", "button").on("click", message).children(name)),
			h.output.children(chosen.join(", ")),
			Table(
				h,
				notes,
				{ chosen, empty: "Write your first note.", label: "Notes", onChoose: (ids) => Message.Chose({ ids }), search: true },
				(columns) => [
					columns.title("Title", (title, { id }) => h.a.attr("href", `/notes/${id}`).children(title), { wraps: true }),
					columns.kind("Kind", { idea: "Idea", list: "List" }, { filters: true }),
					columns.words("Words", { none: "Counting…" }),
				],
			),
			Table(h, notes, { group: ({ kind }) => kind, label: "Short list", showFirst: 2 }, (columns, own) => [
				columns.title("Title", { sorted: "down" }),
				own("Read", ({ id }) => h.button.attr("type", "button").children(`Read ${id}`), { headed: false }),
			]),
		);
	},
});
