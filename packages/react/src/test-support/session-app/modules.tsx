import { createRoute, Outlet } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { permission } from "@shivaedev/access/permission.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { queryRoute } from "#client/adapters/queryRoute.ts";
import { clientModule } from "#client/module.ts";
import { Counter } from "#test/client-app/backend.ts";
import { CountView } from "#test/client-app/views.tsx";
import { Almanac, Diary, Workspace } from "#test/session-app/backend.ts";
import {
	AlmanacPage,
	Broken,
	ClockPage,
	ClosedPage,
	DeleteAccountButton,
	DiaryView,
	FragilePage,
	Home,
	MarketingPage,
	MissingPage,
	OwnErrorScreen,
	ReloadingErrorScreen,
	RetryScreen,
	SignIn,
	SignOutButton,
	StartPage,
	WorkspacePage,
} from "#test/session-app/screens.tsx";

export const ReadReports = permission("reports.read");

export const accountModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: SignIn, getParentRoute: () => root, path: "/sign-in", staticData: { signedOut: true } }),
		createRoute({ component: () => <SignIn title="Join" />, getParentRoute: () => root, path: "/join", staticData: { signedOut: true } }),
	],
}));

export const clockModule = clientModule({}, (_clients, { runtime }) => ({
	routes: (root) => [createRoute({ component: () => <ClockPage runtime={runtime} />, getParentRoute: () => root, path: "/clock" })],
}));

export const countModule = clientModule({ tally: Counter }, ({ tally }) => ({
	routes: (root) => [
		createRoute({
			component: (): ReactElement => (
				<main>
					<h1>Count</h1>
					<CountView counter={tally} name="Count" />
				</main>
			),
			getParentRoute: () => root,
			path: "/count",
		}),
	],
}));

export const notesModule = clientModule({}, () => ({
	routes: (root) => {
		const notes = createRoute({
			component: (): ReactElement => {
				const { auth, session } = notes.useRouteContext();
				return (
					<main>
						<h1>Notes for {session()?.user.id}</h1>
						<SignOutButton signOut={auth.signOut} />
						<DeleteAccountButton />
					</main>
				);
			},
			getParentRoute: () => root,
			path: "/notes",
			staticData: { signedIn: true },
		});
		return [notes];
	},
}));

// The reports layout carries the permission, so its index, a literal child and a parameter child all need it.
export const reportsModule = clientModule({}, () => ({
	routes: (root) => {
		const reports = createRoute({ component: Outlet, getParentRoute: () => root, path: "/reports", staticData: { permission: ReadReports } });
		return [
			reports.addChildren([
				createRoute({ component: () => <h1>Reports</h1>, getParentRoute: () => reports, path: "/" }),
				createRoute({ component: () => <h1>New report</h1>, getParentRoute: () => reports, path: "/new" }),
				createRoute({ component: () => <h1>Report</h1>, getParentRoute: () => reports, path: "/{$reportId}" }),
			]),
		];
	},
}));

export const diaryModule = clientModule({ diary: Diary }, ({ diary }) => ({
	routes: (root) => [createRoute({ component: () => <DiaryView diary={diary} />, getParentRoute: () => root, path: "/diary" })],
}));

export const journalModule = clientModule({ diary: Diary, tally: Counter }, ({ diary, tally }) => ({
	routes: (root) => [
		createRoute({
			component: () => <h1>Ledger</h1>,
			getParentRoute: () => root,
			...queryRoute(() => tally.count.query()),
			path: "/ledger",
			staticData: { permission: ReadReports },
		}),
		createRoute({ component: StartPage, getParentRoute: () => root, path: "/start", staticData: { signedIn: true } }),
		createRoute({
			component: () => <h1>Journal</h1>,
			getParentRoute: () => root,
			...queryRoute(() => diary.entries.query()),
			path: "/journal",
			staticData: { signedIn: true },
		}),
	],
}));

export const vaultModule = clientModule({ tally: Counter }, ({ tally }) => ({
	routes: (root) => {
		const layout = createRoute({ getParentRoute: () => root, id: "_vault", ...queryRoute(() => tally.count.query()) });
		return [
			layout.addChildren([
				createRoute({ component: () => <h1>Vault</h1>, getParentRoute: () => layout, path: "/vault", staticData: { permission: ReadReports } }),
			]),
		];
	},
}));

export const brokenModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: Broken, errorComponent: () => <h1>Broken</h1>, getParentRoute: () => root, path: "/broken" }),
		createRoute({
			component: () => <h1>Sealed</h1>,
			getParentRoute: () => root,
			loader: () => {
				throw new Forbidden({ message: "Sealed for alice" });
			},
			path: "/sealed",
		}),
	],
}));

export const crashingModule = clientModule({ tally: Counter }, ({ tally }) => ({
	routes: (root) => {
		const count = queryRoute(() => tally.count.query());
		const lay = createRoute({ component: Outlet, errorComponent: OwnErrorScreen, getParentRoute: () => root, path: "/lay" });
		const plain = createRoute({ component: Outlet, getParentRoute: () => lay, path: "/plain" });
		const room = createRoute({ component: Outlet, getParentRoute: () => root, notFoundComponent: () => <h1>No such room</h1>, path: "/room" });
		return [
			createRoute({ component: FragilePage, getParentRoute: () => root, path: "/fragile" }),
			createRoute({ component: FragilePage, getParentRoute: () => root, loader: () => Promise.resolve("loaded"), path: "/fragile/loaded" }),
			createRoute({ component: FragilePage, errorComponent: OwnErrorScreen, getParentRoute: () => root, path: "/fragile/own-screen" }),
			createRoute({ component: ClosedPage, getParentRoute: () => root, path: "/closed" }),
			createRoute({ component: ClosedPage, errorComponent: OwnErrorScreen, getParentRoute: () => root, path: "/closed/own-screen" }),
			createRoute({ component: MissingPage, errorComponent: OwnErrorScreen, getParentRoute: () => root, path: "/missing" }),
			createRoute({
				...count,
				component: FragilePage,
				errorComponent: () => <RetryScreen retry={count.useRetry()} />,
				getParentRoute: () => root,
				path: "/fragile/query",
			}),
			createRoute({ component: FragilePage, errorComponent: ReloadingErrorScreen, getParentRoute: () => root, path: "/fragile/reloading" }),
			lay.addChildren([
				createRoute({ component: FragilePage, getParentRoute: () => lay, path: "/child" }),
				plain.addChildren([createRoute({ component: FragilePage, getParentRoute: () => plain, path: "/grandchild" })]),
			]),
			room.addChildren([createRoute({ component: ClosedPage, errorComponent: OwnErrorScreen, getParentRoute: () => room, path: "/closed" })]),
		];
	},
}));

export const warmAlmanacModule = clientModule({ almanac: Almanac, tally: Counter }, ({ almanac, tally }) => ({
	routes: (root) => [createRoute({ component: () => <AlmanacPage almanac={almanac} />, getParentRoute: () => root, path: "/almanac" })],
	warm: [almanac.today.query(), tally.count.query()],
}));

export const almanacMenuModule = clientModule({ almanac: Almanac }, ({ almanac }) => ({
	menu: [<AlmanacPage almanac={almanac} key="almanac" />],
	warm: [almanac.today.query()],
}));

export const marketingModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: () => <MarketingPage title="Welcome" />, getParentRoute: () => root, path: "/", staticData: { marketing: true } }),
		createRoute({ component: () => <MarketingPage title="About" />, getParentRoute: () => root, path: "/about", staticData: { marketing: true } }),
	],
}));

export const blogModule = clientModule({}, () => ({
	routes: (root) => {
		const blog = createRoute({
			component: () => (
				<>
					<MarketingPage title="Blog" />
					<Outlet />
				</>
			),
			getParentRoute: () => root,
			path: "/blog",
			staticData: { marketing: true },
		});
		return [
			blog.addChildren([
				createRoute({
					component: () => <h2>Members post</h2>,
					getParentRoute: () => blog,
					path: "/members",
					staticData: { permission: ReadReports },
				}),
			]),
		];
	},
}));

export const signedInHomeModule = clientModule({}, () => ({
	routes: (root) => {
		const home = createRoute({
			component: (): ReactElement => <Home signOut={home.useRouteContext().auth.signOut} />,
			getParentRoute: () => root,
			path: "/",
			staticData: { signedIn: true },
		});
		return [home];
	},
}));

export const guardedMarketingModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({
			component: () => <MarketingPage title="Pricing" />,
			getParentRoute: () => root,
			path: "/pricing",
			staticData: { marketing: true, signedIn: true },
		}),
	],
}));

export const workspaceShellModule = clientModule({ workspace: Workspace }, ({ workspace }) => ({
	routes: (root) => [createRoute({ component: WorkspacePage, getParentRoute: () => root, path: "/workspace" })],
	shell: queryRoute(() => workspace.current.query()),
}));

export const countShellModule = clientModule({ tally: Counter }, ({ tally }) => ({ shell: queryRoute(() => tally.count.query()) }));

export const countHomeModule = clientModule({ tally: Counter }, ({ tally }) => ({
	routes: (root) => {
		const count = queryRoute(() => tally.count.query());
		return [createRoute({ component: () => <h1>Count home</h1>, getParentRoute: () => root, ...count, path: "/", staticData: { signedIn: true } })];
	},
}));

export const pathlessHomeModule = clientModule({}, () => ({
	routes: (root) => {
		const layout = createRoute({ getParentRoute: () => root, id: "_signed-in", staticData: { signedIn: true } });
		const home = createRoute({
			component: (): ReactElement => <Home signOut={home.useRouteContext().auth.signOut} />,
			getParentRoute: () => layout,
			path: "/",
		});
		return [layout.addChildren([home])];
	},
}));

export const deskModule = clientModule({}, () => ({
	routes: (root) => {
		const desk = createRoute({ getParentRoute: () => root, id: "_desk" });
		return [
			desk.addChildren([
				createRoute({ component: () => <h1>Desk notes</h1>, getParentRoute: () => desk, path: "/notes" }),
				createRoute({ component: () => <h1>Desk report</h1>, getParentRoute: () => desk, path: "/reports/$id" }),
			]),
		];
	},
}));

export const ledgerModule = clientModule({}, () => ({
	routes: (root) => {
		const ledger = createRoute({ component: Outlet, getParentRoute: () => root, path: "/ledger", staticData: { signedIn: true } });
		return [
			ledger.addChildren([
				createRoute({ component: () => <h1>Ledger index</h1>, getParentRoute: () => ledger, path: "/" }),
				createRoute({ component: () => <h1>Ledger entry</h1>, getParentRoute: () => ledger, path: "/entries/$entryId" }),
			]),
		];
	},
}));
