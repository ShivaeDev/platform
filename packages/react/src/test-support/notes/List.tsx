import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { DeleteNote } from "#test/notes/Delete.tsx";
import { FreeSpace } from "#test/notes/FreeSpace.tsx";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

interface NoteListProps {
	readonly api: ContractClient<typeof Notes>;
	readonly children: ReactNode;
	readonly notes: readonly Note[];
}

function Row({ api, note }: { readonly api: NoteListProps["api"]; readonly note: Note }) {
	return (
		<li>
			<span>
				<Link params={{ noteId: String(note.id) }} to="/notes/$noteId">
					{note.title}
				</Link>{" "}
				in {note.notebook}
			</span>
			<DeleteNote note={note} notes={api} />
		</li>
	);
}

export function NoteList({ api, children, notes }: NoteListProps) {
	return (
		<main>
			<h1>Your notes</h1>
			{children}
			<ul aria-label="Notes">
				{notes.map((note) => (
					<Row api={api} key={note.id} note={note} />
				))}
			</ul>
			<FreeSpace />
		</main>
	);
}
