import { createRoute, Outlet } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { queryRoute } from "#client/adapters/queryRoute.ts";
import { clientModule } from "#client/module.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import { ErrorScreen } from "#test/notes/ErrorScreen.tsx";
import { Everything } from "#test/notes/Everything.tsx";
import { Find } from "#test/notes/Find.tsx";
import { Focus } from "#test/notes/Focus.tsx";
import { Help } from "#test/notes/Help.tsx";
import { NoteList } from "#test/notes/List.tsx";
import { NewNote } from "#test/notes/New.tsx";
import { Notebooks } from "#test/notes/Notebooks.tsx";
import { NotebooksPage } from "#test/notes/NotebooksPage.tsx";
import { Notes } from "#test/notes/Notes.ts";
import { NotePage } from "#test/notes/Page.tsx";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import { Today } from "#test/notes/Today.tsx";

export function notesModule(parts: AppParts) {
	return clientModule({ notes: Notes }, ({ notes }) => ({
		...(parts.own.has("note count in the menu") ? { shell: queryRoute(() => notes.list.query()) } : {}),
		menu: parts.own.has("notebooks in the menu") ? [<Notebooks key="notebooks" />] : [],
		routes: (root) => {
			const listQuery = queryRoute(() => notes.list.query());
			const list = createRoute({
				component: (): ReactElement => {
					const { data } = listQuery.useQuery();
					return (
						<NoteList notes={data}>
							<NewNote />
						</NoteList>
					);
				},
				getParentRoute: () => root,
				...listQuery,
				head: () => ({ meta: [{ content: "Every note you wrote", name: "description" }] }),
				path: "/",
				staticData: { signedIn: true, title: "Your notes" },
			});
			const noteQuery = queryRoute(({ params }: { params: { noteId: string } }) => notes.get.query({ id: Number(params.noteId) }), {
				failures: { NoteLocked: ({ message }) => ({ message: `${message} Ask bob.` }), NoteSyncing: "message" },
			});
			const layout = createRoute({
				component: Outlet,
				getParentRoute: () => root,
				id: "note-pages",
				...(parts.own.has("error screen") ? { errorComponent: ErrorScreen } : {}),
			});
			const note = createRoute({
				component: (): ReactElement => {
					const loaded = noteQuery.useLoaded();
					const { data } = noteQuery.useQuery();
					return <NotePage note={loaded} title={data.title} />;
				},
				getParentRoute: () => layout,
				...noteQuery,
				path: "/notes/$noteId",
				staticData: { signedIn: true, title: "Note" },
			});
			const notebooks = createRoute({
				component: NotebooksPage,
				getParentRoute: () => root,
				path: "/notebooks",
				staticData: { signedIn: true },
			});
			const help = createRoute({
				component: Help,
				getParentRoute: () => root,
				path: "/help",
			});
			const focus = createRoute({
				component: Focus,
				getParentRoute: () => root,
				path: "/focus",
				staticData: { signedIn: true },
			});
			const today = createRoute({
				component: (): ReactElement => <Today shown={parts.shown} />,
				getParentRoute: () => root,
				path: "/today",
				staticData: { signedIn: true },
			});
			const everythingQuery = queryRoute(() => notes.everything.query());
			const everything = createRoute({
				component: (): ReactElement => <Everything query={everythingQuery.useQuery()} />,
				getParentRoute: () => root,
				...everythingQuery,
				path: "/everything",
				staticData: { permission: ReadEverything },
			});
			const findQuery = queryRoute(({ search }: { search: { text: string } }) => notes.find.query(search));
			const find = createRoute({
				component: (): ReactElement => <Find asked={find.useSearch().text} />,
				getParentRoute: () => root,
				...findQuery,
				path: "/find",
				staticData: { signedIn: true, title: "Find a note" },
				validateSearch: ({ text = "" }: Record<string, unknown>) => ({ text: String(text) }),
			});
			return [list, layout.addChildren([note]), notebooks, help, focus, today, everything, find];
		},
		warm: parts.own.has("warm list") ? [notes.list.query()] : [],
	}));
}
