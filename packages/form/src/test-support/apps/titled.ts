import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Note = Schema.Struct({ id: Schema.Number, title: Schema.Trim.check(Schema.isNonEmpty()) });

// Each time the page moves on, the note has the next of `titles`.
export function titled(...titles: readonly [string, ...string[]]) {
	return shows((server) => {
		const Form = form(server.saves(Note), (note, { save }) => [note.title("Title"), save("Save")]);
		return (h, turn) => Form(h, { id: 1, title: titles[turn] ?? titles[0] });
	});
}
