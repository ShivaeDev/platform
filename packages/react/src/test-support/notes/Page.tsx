import { Link } from "@tanstack/react-router";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { PersistedDraftConfig } from "@shivaedev/form/persistence.ts";
import { useField } from "@shivaedev/form/react.ts";
import type { LoadedRow } from "#client/adapters/queryRoute.ts";
import { useEditor } from "#client/editor.ts";
import { Chart } from "#test/notes/Chart.tsx";
import { ClearText } from "#test/notes/ClearText.tsx";
import { DeleteNote } from "#test/notes/Delete.tsx";
import type { Notes } from "#test/notes/Notes.ts";
import { PinButton } from "#test/notes/PinButton.tsx";
import { SameNotebook } from "#test/notes/SameNotebook.tsx";
import { SaveStatus } from "#test/notes/SaveStatus.tsx";
import { TextField } from "#test/notes/TextField.tsx";

const WORDS = { NoteLocked: "message", NoteSyncing: "message" } as const;

type NotesClient = ContractClient<typeof Notes>;

interface NotePageProps {
	readonly draft: PersistedDraftConfig;
	readonly note: LoadedRow<ReturnType<NotesClient["get"]["query"]>>;
	readonly notes: NotesClient;
	readonly title: string;
}

export function NotePage({ draft, note, notes, title }: NotePageProps) {
	const { id } = note.loaded;
	const editor = useEditor(notes.save, { ...note, failures: WORDS, fixed: { id }, persistedDraft: draft });
	return (
		<main>
			<h1>{title}</h1>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					editor.save();
				}}
			>
				<TextField label="Title" {...useField(editor.form, "title")} />
				<TextField label="Text" {...useField(editor.form, "text")} />
				<button type="submit">Save</button>
				<button onClick={editor.revert} type="button">
					Discard changes
				</button>
			</form>
			<SaveStatus dirty={editor.dirty} saving={editor.saving} />
			<button onClick={editor.query.refresh} type="button">
				Refresh
			</button>
			<Chart text={editor.query.data.text} />
			<ClearText note={editor.query.data} notes={notes} />
			<PinButton note={editor.query.data} notes={notes} />
			<DeleteNote note={editor.query.data} notes={notes} />
			<Link params={{ noteId: String(id + 1) }} to="/notes/$noteId">
				Next note
			</Link>
			<SameNotebook note={editor.query.data} notes={notes} />
		</main>
	);
}
