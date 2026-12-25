import { Link } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useArrived } from "#client/useArrived.ts";
import { EditSheet } from "#test/notes/EditSheet.tsx";
import { FreeSpace } from "#test/notes/FreeSpace.tsx";
import { PinSwitch } from "#test/notes/PinSwitch.tsx";
import type { Note } from "#test/notes/Store.ts";
import { useDeletion } from "#test/notes/useDeletion.ts";

interface NoteListProps {
	readonly children: ReactNode;
	readonly notes: readonly Note[];
}

interface RowProps {
	readonly arrived: boolean;
	readonly note: Note;
	readonly onDelete: () => void;
	readonly onEdit: () => void;
}

function Row({ arrived, note, onDelete, onEdit }: RowProps) {
	return (
		<li className={arrived ? "animate-arrived" : undefined}>
			<span>
				<Link params={{ noteId: String(note.id) }} to="/notes/$noteId">
					{note.title}
				</Link>{" "}
				in {note.notebook}
			</span>
			<PinSwitch note={note} />
			<button onClick={onEdit} type="button">
				Edit {note.title}
			</button>
			<button onClick={onDelete} type="button">
				Delete {note.title}
			</button>
		</li>
	);
}

// The sheet stays on the screen while she goes from one note to the next.
function OpenSheet({ note }: { readonly note: Note | undefined }) {
	if (note === undefined) {
		return null;
	}
	return <EditSheet note={note} />;
}

export function NoteList({ children, notes }: NoteListProps) {
	const arrived = useArrived(notes);
	const deletion = useDeletion();
	const [edited, edit] = useState<Note["id"]>();
	return (
		<main>
			<h1>Your notes</h1>
			{children}
			<ul aria-label="Notes">
				{notes.map((note) => (
					<Row
						arrived={arrived.has(note.id)}
						key={note.id}
						note={note}
						onDelete={() => deletion.dispatch({ id: note.id })}
						onEdit={() => edit(note.id)}
					/>
				))}
			</ul>
			<OpenSheet note={notes.find(({ id }) => id === edited)} />
			<FreeSpace />
		</main>
	);
}
