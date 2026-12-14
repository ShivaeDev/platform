import { createRoute } from "@tanstack/react-router";
import { Option } from "effect";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { NotesScreen } from "#test/shell/client/NotesScreen.tsx";
import { Settings } from "#test/shell/client/Settings.tsx";
import { SignIn } from "#test/shell/client/SignIn.tsx";
import { Notes } from "#test/shell/notes.ts";

// The landing page, sign-in and the page that explains the app stand in one module, as they do in an application that never split them.
export const accountModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: () => <h1>Notes for everyone</h1>, getParentRoute: () => root, path: "/", staticData: { marketing: true } }),
		createRoute({ component: () => <h1>What Notes does</h1>, getParentRoute: () => root, path: "/about", staticData: { marketing: true } }),
		createRoute({ component: () => <SignIn auth={root.useRouteContext().auth} />, getParentRoute: () => root, path: "/sign-in" }),
		createRoute({ component: () => <h1>Choose a new password</h1>, getParentRoute: () => root, path: "/reset-password" }),
	],
}));

export const notesModule = clientModule({ notes: Notes }, ({ notes }) => ({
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
