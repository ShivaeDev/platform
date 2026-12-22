import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import type { PersistedDraftConfig } from "@shivaedev/form/persistence.ts";
import { queryRoute } from "#client/adapters/queryRoute.ts";
import { clientModule } from "#client/module.ts";
import { NoteList } from "#test/notes/List.tsx";
import { NewNote } from "#test/notes/New.tsx";
import { Notes } from "#test/notes/Notes.ts";
import { NotePage } from "#test/notes/Page.tsx";

export function notesModule(persistence: Omit<PersistedDraftConfig, "key">) {
	return clientModule({ notes: Notes }, ({ notes }) => ({
		routes: (root) => {
			const listQuery = queryRoute(() => notes.list.query());
			const list = createRoute({
				component: (): ReactElement => {
					const { data } = listQuery.useQuery();
					return (
						<NoteList notes={data}>
							<NewNote draft={{ ...persistence, key: "new-note" }} existing={data} notes={notes} />
						</NoteList>
					);
				},
				getParentRoute: () => root,
				...listQuery,
				path: "/",
				staticData: { signedIn: true },
			});
			const noteQuery = queryRoute(({ params }: { params: { noteId: string } }) => notes.get.query({ id: Number(params.noteId) }));
			const note = createRoute({
				component: (): ReactElement => {
					const loaded = noteQuery.useLoaded();
					return <NotePage draft={{ ...persistence, key: `note-${loaded.loaded.id}` }} note={loaded} notes={notes} />;
				},
				getParentRoute: () => root,
				...noteQuery,
				path: "/notes/$noteId",
				staticData: { signedIn: true },
			});
			return [list, note];
		},
	}));
}
