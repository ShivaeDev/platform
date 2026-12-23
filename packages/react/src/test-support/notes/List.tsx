import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { FreeSpace } from "#test/notes/FreeSpace.tsx";
import { PinSwitch } from "#test/notes/PinSwitch.tsx";
import type { Note } from "#test/notes/Store.ts";
import { useDeletion } from "#test/notes/useDeletion.ts";

interface NoteListProps {
	readonly children: ReactNode;
	readonly notes: readonly Note[];
}

interface RowProps {
	readonly note: Note;
	readonly onDelete: () => void;
}

function Row({ note, onDelete }: RowProps) {
	return (
		<li>
			<span>
				<Link params={{ noteId: String(note.id) }} to="/notes/$noteId">
					{note.title}
				</Link>{" "}
				in {note.notebook}
			</span>
			<PinSwitch note={note} />
			<button onClick={onDelete} type="button">
				Delete {note.title}
			</button>
		</li>
	);
}

export function NoteList({ children, notes }: NoteListProps) {
	const deletion = useDeletion({ concurrent: true });
	return (
		<main>
			<h1>Your notes</h1>
			{children}
			<ul aria-label="Notes">
				{notes.map((note) => (
					<Row key={note.id} note={note} onDelete={() => deletion.dispatch({ id: note.id })} />
				))}
			</ul>
			<FreeSpace />
		</main>
	);
}
