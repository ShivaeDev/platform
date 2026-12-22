import { createRoute, Outlet } from "@tanstack/react-router";
import { Effect, Schema } from "effect";
import type { ReactElement } from "react";
import type { PersistedDraftConfig } from "@shivaedev/form/persistence.ts";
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
import { Notes } from "#test/notes/Notes.ts";
import { NotePage } from "#test/notes/Page.tsx";
import { ReadEverything } from "#test/notes/ReadEverything.ts";

const Search = Schema.Struct({ text: Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed(""))) });

export function notesModule(persistence: Omit<PersistedDraftConfig, "key">, parts: AppParts) {
	return clientModule({ notes: Notes }, ({ notes }, { runtime }) => ({
		...(parts.own.has("note count in the menu") ? { shell: queryRoute(() => notes.list.query()) } : {}),
		menu: parts.own.has("notebooks in the menu") ? [<Notebooks key="notebooks" notes={notes} />] : [],
		routes: (root) => {
			const listQuery = queryRoute(() => notes.list.query());
			const list = createRoute({
				component: (): ReactElement => {
					const { data } = listQuery.useQuery();
					return (
						<NoteList api={notes} notes={data}>
							<NewNote draft={{ ...persistence, key: "new-note" }} notes={notes} />
						</NoteList>
					);
				},
				getParentRoute: () => root,
				...listQuery,
				head: () => ({ meta: [{ title: "Your notes" }, { content: "Every note you wrote", name: "description" }] }),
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
					return <NotePage draft={{ ...persistence, key: `note-${data.id}` }} note={loaded} notes={notes} title={data.title} />;
				},
				getParentRoute: () => layout,
				...noteQuery,
				path: "/notes/$noteId",
				staticData: { signedIn: true, title: "Note" },
			});
			const notebooks = createRoute({
				component: (): ReactElement => <Notebooks notes={notes} />,
				getParentRoute: () => root,
				path: "/notebooks",
				staticData: { signedIn: true },
			});
			const help = createRoute({
				component: (): ReactElement => <Help notes={notes} />,
				getParentRoute: () => root,
				path: "/help",
			});
			const focus = createRoute({
				component: (): ReactElement => <Focus notes={notes} runtime={runtime} />,
				getParentRoute: () => root,
				path: "/focus",
				staticData: { signedIn: true },
			});
			const everythingQuery = queryRoute(() => notes.everything.query());
			const everything = createRoute({
				component: (): ReactElement => <Everything notes={notes} query={everythingQuery.useQuery()} />,
				getParentRoute: () => root,
				...everythingQuery,
				path: "/everything",
				staticData: { permission: ReadEverything },
			});
			const findQuery = queryRoute(({ search }: { search: { text: string } }) => notes.find.query(search));
			const find = createRoute({
				component: (): ReactElement => <Find asked={find.useSearch().text} notes={notes} />,
				getParentRoute: () => root,
				...findQuery,
				path: "/find",
				staticData: { signedIn: true, title: "Find a note" },
				validateSearch: Schema.toStandardSchemaV1(Search),
			});
			return [list, layout.addChildren([note]), notebooks, help, focus, everything, find];
		},
		warm: parts.own.has("warm list") ? [notes.list.query()] : [],
	}));
}
