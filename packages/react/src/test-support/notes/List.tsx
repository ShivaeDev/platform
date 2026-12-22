import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { Note } from "#test/notes/Store.ts";

export function NoteList({ children, notes }: { readonly children: ReactNode; readonly notes: readonly Note[] }) {
	return (
		<main>
			<h1>Your notes</h1>
			{children}
			<ul aria-label="Notes">
				{notes.map((note) => (
					<li key={note.id}>
						<Link params={{ noteId: String(note.id) }} to="/notes/$noteId">
							{note.title}
						</Link>{" "}
						in {note.notebook}
					</li>
				))}
			</ul>
		</main>
	);
}
