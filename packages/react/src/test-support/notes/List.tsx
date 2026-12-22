import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { FreeSpace } from "#test/notes/FreeSpace.tsx";
import type { Notes } from "#test/notes/Notes.ts";
import { PinSwitch } from "#test/notes/PinSwitch.tsx";
import type { Note } from "#test/notes/Store.ts";
import { useDeletion } from "#test/notes/useDeletion.ts";

interface NoteListProps {
	readonly api: ContractClient<typeof Notes>;
	readonly children: ReactNode;
	readonly notes: readonly Note[];
}

interface RowProps {
	readonly api: NoteListProps["api"];
	readonly note: Note;
	readonly onDelete: () => void;
}

function Row({ api, note, onDelete }: RowProps) {
	return (
		<li>
			<span>
				<Link params={{ noteId: String(note.id) }} to="/notes/$noteId">
					{note.title}
				</Link>{" "}
				in {note.notebook}
			</span>
			<PinSwitch note={note} notes={api} />
			<button onClick={onDelete} type="button">
				Delete {note.title}
			</button>
		</li>
	);
}

export function NoteList({ api, children, notes }: NoteListProps) {
	const deletion = useDeletion(api, { concurrent: true });
	return (
		<main>
			<h1>Your notes</h1>
			{children}
			<ul aria-label="Notes">
				{notes.map((note) => (
					<Row api={api} key={note.id} note={note} onDelete={() => deletion.dispatch({ id: note.id })} />
				))}
			</ul>
			<FreeSpace />
		</main>
	);
}
