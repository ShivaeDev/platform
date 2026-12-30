import { Schema } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { useEditor } from "#client/editor.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";
import { TextField } from "#test/notes/TextField.tsx";

const Written = Schema.Struct({ text: Schema.String, title: Schema.String });

export function EditSheet({ note }: { readonly note: Note }) {
	const editor = useEditor(useClient(Notes).save, {
		failures: { NoteLocked: "message", NoteSyncing: "message", TitleTaken: "message" },
		fields: Written,
		fixed: { id: note.id },
		input: (values) => ({ ...values, version: note.version }),
		keepText: true,
		row: note,
	});
	return (
		<form aria-label="Edit note" method="post" onSubmit={editor.save}>
			<TextField label="Title" {...useField(editor.form, "title")} />
			<TextField label="Text" {...useField(editor.form, "text")} />
			<button type="submit">Save</button>
		</form>
	);
}
