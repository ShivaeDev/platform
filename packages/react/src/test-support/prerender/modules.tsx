import { createRoute, Link } from "@tanstack/react-router";
import { clientModule } from "#client/module.ts";
import { Counter } from "#test/client-app/backend.ts";
import { CountView } from "#test/client-app/views.tsx";
import { About, CrashedQueryPage, ThrowingPage, Welcome } from "#test/prerender/pages.tsx";

// Two public pages, one of which names its title through TanStack's own head option.
export const marketingModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: Welcome, getParentRoute: () => root, path: "/", staticData: { marketing: true } }),
		createRoute({
			component: About,
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "About Tally" }, { content: "What Tally is for", name: "description" }] }),
			path: "/about",
			staticData: { marketing: true },
		}),
	],
}));

// The app's own pages: a signed-in page and one that reads the server, neither of which is rendered at build time.
export const appModule = clientModule({ tally: Counter }, ({ tally }) => ({
	routes: (root) => [
		createRoute({
			component: () => (
				<main>
					<h1>Notes</h1>
					<Link to="/archive">Archive</Link>
				</main>
			),
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "Your notes" }, { content: "Notes, newest first", name: "description" }] }),
			path: "/notes",
			staticData: { signedIn: true },
		}),
		createRoute({
			component: () => <h1>Archive</h1>,
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "Archived notes" }] }),
			path: "/archive",
			staticData: { signedIn: true },
		}),
		createRoute({ component: () => <CountView counter={tally} name="Count" />, getParentRoute: () => root, path: "/count" }),
	],
}));

export const paramPageModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: () => <h1>Post</h1>, getParentRoute: () => root, path: "/blog/$slug", staticData: { marketing: true } }),
	],
}));

export const loaderPageModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({
			component: () => <h1>Pricing</h1>,
			getParentRoute: () => root,
			loader: () => 42,
			path: "/pricing",
			staticData: { marketing: true },
		}),
	],
}));

export const guardedPageModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({
			component: () => <h1>Members</h1>,
			getParentRoute: () => root,
			path: "/members",
			staticData: { marketing: true, signedIn: true },
		}),
	],
}));

export const guardedParentModule = clientModule({}, () => ({
	routes: (root) => {
		const members = createRoute({ getParentRoute: () => root, id: "members", staticData: { signedIn: true } });
		return [
			members.addChildren([
				createRoute({ component: () => <h1>Perks</h1>, getParentRoute: () => members, path: "/perks", staticData: { marketing: true } }),
			]),
		];
	},
}));

export const readingPageModule = clientModule({ tally: Counter }, ({ tally }) => ({
	routes: (root) => [
		createRoute({
			component: () => <CountView counter={tally} name="Count" />,
			getParentRoute: () => root,
			path: "/live",
			staticData: { marketing: true },
		}),
	],
}));

export const crashedQueryModule = clientModule({}, () => ({
	routes: (root) => [createRoute({ component: CrashedQueryPage, getParentRoute: () => root, path: "/quotes", staticData: { marketing: true } })],
}));

export const throwingPageModule = clientModule({}, () => ({
	routes: (root) => [createRoute({ component: ThrowingPage, getParentRoute: () => root, path: "/press", staticData: { marketing: true } })],
}));
