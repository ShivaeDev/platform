import { createRoute } from "@tanstack/react-router";
import { Option } from "effect";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { NotesScreen } from "#test/shell/client/NotesScreen.tsx";
import { Settings } from "#test/shell/client/Settings.tsx";
import { SignIn } from "#test/shell/client/SignIn.tsx";
import { Notes } from "#test/shell/notes.ts";

// The landing page and sign-in stand in one module, as they do in an application that never split them.
const accountModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: () => <h1>Notes for everyone</h1>, getParentRoute: () => root, path: "/", staticData: { marketing: true } }),
		createRoute({ component: () => <SignIn auth={root.useRouteContext().auth} />, getParentRoute: () => root, path: "/sign-in" }),
	],
}));

const notesModule = clientModule({ notes: Notes }, ({ notes }) => ({
	routes: (root) => {
		const join = createRoute({
			component: () => <h1>Join {join.useParams().code}</h1>,
			getParentRoute: () => root,
			path: "/join/$code",
			staticData: { signedIn: true },
		});
		return [
			createRoute({
				component: () => <NotesScreen auth={root.useRouteContext().auth} titles={Option.getOrElse(useQuery(notes.list.query()).data, () => [])} />,
				getParentRoute: () => root,
				path: "/",
				staticData: { signedIn: true },
			}),
			createRoute({ component: Settings, getParentRoute: () => root, path: "/settings", staticData: { signedIn: true } }),
			join,
		];
	},
}));

export const notesClient = clientApp([accountModule, notesModule]);
