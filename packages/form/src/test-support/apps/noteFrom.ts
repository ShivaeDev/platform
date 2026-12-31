import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Note = Schema.Struct({
	exerciseId: Schema.NullOr(Schema.String),
	id: Schema.Number,
	text: Schema.String,
	title: Schema.Trim.check(Schema.isNonEmpty()),
	version: Schema.Int,
});
export type Note = typeof Note.Type;
export const first: Note = { exerciseId: null, id: 1, text: "Eggs\nMilk", title: "Buy", version: 1 };

// Each time the page moves on, it hands the form the next of `rows`.
export function noteFrom(rows: readonly [Note, ...Note[]]) {
	return shows((server) => {
		const Form = form(
			server.command(Note, (note) => ({ ...note, version: note.version + 1 })),
			(note, { dirty, hint, save }, page: { readonly people: readonly string[] }) => [
				note.title("Title"),
				note.text("Text"),
				save("Save"),
				hint(`${dirty ? "Unsaved" : "Nothing to save"}, seen by ${page.people.length}`),
			],
		);
		return (h, turn) => Form(h, { props: { ...(rows[turn] ?? rows[0]), people: Array.from({ length: turn }, () => "Ada") } });
	});
}
