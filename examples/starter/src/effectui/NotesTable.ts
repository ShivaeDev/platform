import { Order, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { AppRoute } from "#effectui/routes.ts";
import { badge, buttonClass } from "#effectui/ui.ts";
import { Note } from "#modules/notes/model.ts";

type SavedNote = typeof Note.Type;
const Message = UiSchema.TaggedEnum({ ChangedNotes: { arrived: Schema.Array(Schema.Number) }, ClickedTitle: {} });

const byTitle = Order.mapInput(Order.String, (note: SavedNote) => note.title.toLowerCase());
const SORTS = { ascending: byTitle, descending: Order.flip(byTitle) };
const HEAD = "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground";
const CELL = "p-2 align-middle whitespace-nowrap";

function words(count: number | null) {
	return count === null ? "Counting words…" : `${count} ${count === 1 ? "word" : "words"}`;
}

const row = (h: Html.H<typeof Message.Type>, note: SavedNote, arrived: boolean) =>
	h.tr
		.key(`${note.id}`)
		.class("border-b transition-colors hover:bg-muted/50", arrived && "animate-arrived")
		.children(
			h.td.class(CELL).children(
				h.a
					.attr("href", AppRoute.Note.href({ params: { noteId: note.id } }))
					.class("wrap-break-word underline")
					.children(note.title),
			),
			h.td.class(CELL).children(h.span.class(badge).children(words(note.wordCount))),
		);

export const NotesTable = Html.component({
	message: Message,
	model: Schema.Struct({ arrived: Schema.Array(Schema.Number), sort: Schema.Literals(["none", "ascending", "descending"]) }),
	name: "NotesTable",
	props: Schema.Struct({ notes: Schema.Array(Schema.toType(Note.json)) }),
}).make({
	init: () => ({ arrived: [], sort: "none" as const }),
	onPropsChange: ({ notes }, previous) => {
		const known = new Set(previous.notes.map(({ id }) => id));
		return Message.ChangedNotes({ arrived: notes.flatMap(({ id }) => (known.has(id) ? [] : [id])) });
	},
	update: {
		ChangedNotes: ($, { arrived }) => $.evolve({ arrived }),
		ClickedTitle: ($) => $.evolve({ sort: $.model.sort === "ascending" ? ("descending" as const) : ("ascending" as const) }),
	},
	view: (h, { arrived, sort }) => {
		const notes = sort === "none" ? h.props.notes : h.props.notes.toSorted(SORTS[sort]);
		return h.div.class("overflow-hidden rounded-md border").children(
			h.div.class("relative w-full overflow-x-auto").children(
				h.table
					.attr("aria-label", "Saved notes")
					.class("w-full caption-bottom text-sm")
					.children(
						h.thead.class("[&_tr]:border-b").children(
							h.tr(
								h.th
									.attr("aria-sort", sort)
									.class(HEAD)
									.children(h.button.class(buttonClass("ghost")).on("click", Message.ClickedTitle()).children("Title")),
								h.th.class(HEAD).children("Words"),
							),
						),
						h.tbody.class("[&_tr:last-child]:border-0").children(notes.map((note) => h.lazy(row, note, arrived.includes(note.id)))),
					),
			),
		);
	},
});
