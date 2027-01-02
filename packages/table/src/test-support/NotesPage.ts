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
	Counted: { id: Schema.String, words: Schema.Number },
	Deleted: { ids: Schema.Array(Schema.String) },
	Kept: { ids: Schema.Array(Schema.String) },
});

const KINDS = { idea: "Idea", list: "List" };
const NOTES: readonly (typeof Note.Type)[] = [
	{ id: "milk", kind: "list", title: "Shopping for note 10", words: 30 },
	{ id: "knee", kind: "idea", title: "Shopping for note 9", words: null },
	{ id: "trip", kind: "idea", title: "Packing for the trip", words: 200 },
	{ id: "cats", kind: "list", title: "Names for cats", words: 9 },
];

export const NotesPage = Html.component({
	message: Message,
	model: Schema.Struct({ notes: Schema.Array(Note) }),
	name: "NotesPage",
}).make({
	init: () => ({ notes: NOTES }),
	update: {
		Arrived: ($, { note }) => $.evolve({ notes: (notes) => [...notes, note] }),
		Counted: ($, { id, words }) => $.evolve({ notes: (notes) => notes.map((note) => (note.id === id ? { ...note, words } : note)) }),
		Deleted: ($, { ids }) => $.evolve({ notes: (notes) => notes.filter(({ id }) => !ids.includes(id)) }),
		Kept: ($, { ids }) => $.evolve({ notes: (notes) => notes.filter(({ id }) => ids.includes(id)) }),
	},
	view: (h, { notes }) => {
		const happens = [
			["Somebody adds a note", Message.Arrived({ note: { id: "tent", kind: "idea", title: "A better tent", words: 50 } })],
			["The knee note is counted", Message.Counted({ id: "knee", words: 500 })],
			["The shopping list is deleted", Message.Kept({ ids: ["knee", "trip", "cats"] })],
			["All notes are deleted", Message.Kept({ ids: [] })],
		] as const;
		return h.section(
			happens.map(([name, message]) => h.button.key(name).attr("type", "button").on("click", message).children(name)),
			Table(
				h,
				notes,
				{
					downloads: true,
					empty: "Write your first note.",
					label: "Notes",
					search: true,
					ticked: (chosen) =>
						h.button
							.attr("type", "button")
							.on("click", Message.Deleted({ ids: chosen.map(({ id }) => id) }))
							.children(`Delete ${chosen.map(({ id }) => id).join(", ")}`),
				},
				(column) => [
					column.title("Title", (title, { id }) => h.a.attr("href", `/notes/${id}`).children(title)),
					column.kind("Kind", KINDS, { filters: true }),
					column.words("Words", { none: "Counting…" }),
				],
			),
			Table(h, notes, { downloads: true, group: ({ kind }) => KINDS[kind], label: "Short list", showFirst: 2 }, (column) => [
				column.title("Title", { sorts: "down" }),
				column("Read", ({ id }) => h.button.attr("type", "button").children(`Read ${id}`), { heading: "hidden" }),
			]),
		);
	},
});
