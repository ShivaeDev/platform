import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";
import { Archive } from "#test/tabbed/Archive.tsx";
import { Draft, Note, Notes, Root, Tags } from "#test/tabbed/screens.tsx";

// The one way the notes app with tabs starts, on the web and on a phone.
export function showNotes(container: Element) {
	const root = createRootRoute({ component: Root });
	const routeTree = root.addChildren([
		createRoute({ component: Notes, getParentRoute: () => root, path: "/" }),
		createRoute({ component: Note, getParentRoute: () => root, path: "/note" }),
		createRoute({ component: Tags, getParentRoute: () => root, path: "/tags" }),
		createRoute({ component: Archive, getParentRoute: () => root, path: "/archive" }),
		createRoute({ component: Draft, getParentRoute: () => root, path: "/draft" }),
	]);
	const view = createRoot(container);
	view.render(<RouterProvider router={createRouter({ routeTree })} />);
	return view;
}
