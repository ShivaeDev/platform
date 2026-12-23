import { Effect, Schema } from "effect";
import { useState } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { FieldFailure } from "@shivaedev/form/shape.ts";
import { useCreate } from "#client/create.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";
import { TextField } from "#test/notes/TextField.tsx";

const Line = Schema.Struct({ text: Schema.String });

interface AddLineProps {
	readonly note: Note;
}

function LineForm({ close, note }: AddLineProps & { readonly close: () => void }) {
	const line = useCreate(useClient(Notes).save, {
		failures: { NoteLocked: "message", NoteSyncing: "message", TitleTaken: "message" },
		fields: Line,
		fixed: { id: note.id },
		initialValues: { text: "" },
		input: ({ id, text }) =>
			text === ""
				? Effect.fail(new FieldFailure({ message: "Write something first", path: "text" }))
				: { id, text: `${note.text}, ${text}`, title: note.title, version: note.version },
		onSuccess: close,
	});
	return (
		<form
			aria-label="New line"
			onSubmit={(event) => {
				event.preventDefault();
				line.save();
			}}
		>
			<TextField label="Line" {...useField(line.form, "text")} />
			<button type="submit">Add it</button>
		</form>
	);
}

export function AddLine({ note }: AddLineProps) {
	const [open, setOpen] = useState(false);
	if (open) {
		return <LineForm close={() => setOpen(false)} note={note} />;
	}
	return (
		<button onClick={() => setOpen(true)} type="button">
			Add a line
		</button>
	);
}
