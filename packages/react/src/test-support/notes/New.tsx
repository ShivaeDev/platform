import { Option } from "effect";
import { useState } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "#client/create.ts";
import { Checklist } from "#test/notes/Checklist.tsx";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";
import { TextField } from "#test/notes/TextField.tsx";

interface NewNoteProps {
	readonly notes: ContractClient<typeof Notes>;
}

interface Adding {
	readonly created: Option.Option<Note>;
	readonly saving: boolean;
}

function wording({ created, saving }: Adding, notebook: Note["notebook"]) {
	if (saving) {
		return "Adding…";
	}
	return Option.match(created, { onNone: () => "", onSome: ({ title }) => `Added ${title} to ${notebook}` });
}

interface NotebookPickerProps {
	readonly notebook: Note["notebook"];
	readonly onPick: (notebook: Note["notebook"]) => void;
}

function NotebookPicker({ notebook, onPick }: NotebookPickerProps) {
	return (
		<label>
			Notebook
			<select onChange={(event) => onPick(event.target.value === "Work" ? "Work" : "Home")} value={notebook}>
				<option>Home</option>
				<option>Work</option>
			</select>
		</label>
	);
}

export function NewNote({ notes }: NewNoteProps) {
	const [notebook, setNotebook] = useState<Note["notebook"]>("Home");
	const [addedTo, setAddedTo] = useState(notebook);
	const create = useCreate(notes.add, {
		failures: { ItemRepeated: ({ index, message }) => ({ field: ["items", index, "text"], message }) },
		fixed: { notebook },
		initialValues: { items: [], title: "" },
		onSuccess: () => setAddedTo(notebook),
	});
	return (
		<form
			aria-label="New note"
			onSubmit={(event) => {
				event.preventDefault();
				create.save();
			}}
		>
			<TextField label="New note" {...useField(create.form, "title")} />
			<NotebookPicker notebook={notebook} onPick={setNotebook} />
			<Checklist form={create.form} />
			<button type="submit">Add note</button>
			<p aria-busy={create.saving} aria-live="polite">
				{wording(create, addedTo)}
			</p>
		</form>
	);
}
