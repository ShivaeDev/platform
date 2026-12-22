import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { Archive } from "#test/tabbed/Archive.tsx";
import { Draft, Note, Notes, Root, Tags } from "#test/tabbed/screens.tsx";

// What the notes app with tabs shows, on the web and on a phone.
export function notesView() {
	const root = createRootRoute({ component: Root });
	const routeTree = root.addChildren([
		createRoute({ component: Notes, getParentRoute: () => root, path: "/" }),
		createRoute({ component: Note, getParentRoute: () => root, path: "/note" }),
		createRoute({ component: Tags, getParentRoute: () => root, path: "/tags" }),
		createRoute({ component: Archive, getParentRoute: () => root, path: "/archive" }),
		createRoute({ component: Draft, getParentRoute: () => root, path: "/draft" }),
	]);
	return <RouterProvider router={createRouter({ routeTree })} />;
}
