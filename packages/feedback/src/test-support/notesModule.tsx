import { createRoute } from "@tanstack/react-router";
import { queryRoute } from "@shivaedev/react/client/adapters/queryRoute.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { Notes } from "#generated/test-support/Notes.ts";
import { NotePage, TornPage } from "#test/NotePage.tsx";

export const notesModule = clientModule({ notes: Notes }, ({ notes }) => ({
	routes: (root) => {
		const archived = queryRoute(({ params }: { params: { noteId: string } }) => notes.archived.query({ note: params.noteId }));
		return [
			createRoute({ component: () => <h1>Home</h1>, getParentRoute: () => root, path: "/" }),
			createRoute({ component: NotePage, getParentRoute: () => root, path: "/notes/$noteId", staticData: { signedIn: true } }),
			createRoute({ component: TornPage, getParentRoute: () => root, path: "/torn/$noteId", staticData: { signedIn: true } }),
			createRoute({
				component: () => <h1>{archived.useQuery().data.title}</h1>,
				getParentRoute: () => root,
				path: "/archive/$noteId",
				staticData: { signedIn: true },
				...archived,
			}),
		];
	},
}));
