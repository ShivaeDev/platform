import { Effect, Schema } from "effect";
import { useState } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useField } from "@shivaedev/form/react.ts";
import { FieldFailure } from "@shivaedev/form/shape.ts";
import { useCreate } from "#client/create.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";
import { TextField } from "#test/notes/TextField.tsx";

const Line = Schema.Struct({ text: Schema.String });

interface AddLineProps {
	readonly note: Note;
	readonly notes: ContractClient<typeof Notes>;
}

function LineForm({ close, note, notes }: AddLineProps & { readonly close: () => void }) {
	const line = useCreate(notes.save, {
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

export function AddLine({ note, notes }: AddLineProps) {
	const [open, setOpen] = useState(false);
	if (open) {
		return <LineForm close={() => setOpen(false)} note={note} notes={notes} />;
	}
	return (
		<button onClick={() => setOpen(true)} type="button">
			Add a line
		</button>
	);
}
