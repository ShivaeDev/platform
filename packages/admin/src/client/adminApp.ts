import { type AnyRoute, type AnyRouter, createRoute, useRouter } from "@tanstack/react-router";
import { Array as Arr, Option, Order } from "effect";
import { createElement } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import type { BindContracts, ClientModule, ModuleConnection, RootRoute } from "@shivaedev/react/client/module.ts";
import { AdminFrame, type AdminNavigation } from "#client/AdminFrame.tsx";
import { adminIndexRoute } from "#client/adapters/adminIndexRoute.ts";
import { BesideErrorsContext } from "#client/BesideErrorsContext.ts";
import { ErrorsView } from "#client/ErrorsView.tsx";
import { JobsView } from "#client/JobsView.ts";
import { OverviewView } from "#client/OverviewView.tsx";
import { PersonView } from "#client/PersonView.tsx";
import { SignedInSessions } from "#client/SignedInSessions.tsx";
import type { AdminScreenRoute, AdminScreenRoutes, DetailBelowPage, ScreenPage } from "#client/screenPage.ts";
import { UsersView } from "#client/UsersView.tsx";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { type AdminRoute, type ChecksPermission, permissionOf } from "#page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";

export interface AdminScreen<TPage extends ScreenPage = ScreenPage> {
	readonly bind: (clientsFor: BindContracts, connection: ModuleConnection) => AdminScreenRoute & { readonly detail?: AdminScreenRoute };
	readonly page: TPage;
	readonly route: AdminRoute;
}

export function adminScreen<const TPage extends ScreenPage>(
	page: TPage & ChecksPermission<TPage["contract"]> & DetailBelowPage<TPage>,
	routes: (client: ContractClient<TPage["contract"]>, connection: ModuleConnection) => AdminScreenRoutes<TPage>,
): AdminScreen<TPage> {
	const { contract, detail, path, title } = page;
	const permission = Option.getOrThrow(permissionOf(contract));
	return {
		bind: (clientsFor, connection) => routes(clientsFor({ page: contract }).page, connection),
		page,
		route: { path, permission, title, ...(detail === undefined ? {} : { detail }) },
	};
}

// The menu starts with the overview and the people, goes on with the app's own pages, and ends with what keeps the app running.
const peopleScreens = [
	adminScreen(OverviewPage, () => ({ component: OverviewView })),
	adminScreen(UsersPage, () => ({ component: UsersView, detail: { component: PersonView } })),
] as const;
const operationScreens = [
	adminScreen(ErrorsPage, () => ({ component: ErrorsView })),
	adminScreen(JobsPage, () => ({ component: JobsView })),
	adminScreen(SessionsPage, () => ({ component: SignedInSessions })),
] as const;

type ReadyScreen = (typeof peopleScreens)[number] | (typeof operationScreens)[number];

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly adminRoutes?: readonly AdminRoute[];
	}
}

export interface AdminAppOptions {
	readonly screens: readonly AdminScreen[];
}

const LAYOUT_ID = "/_admin";

export function useAdminNavigation(): readonly AdminNavigation[] {
	const allowed = useCan();
	const layout: AnyRoute | undefined = useRouter<AnyRouter>().routesById[LAYOUT_ID];
	const routes = layout?.options.staticData?.adminRoutes ?? [];
	return routes.filter((route) => allowed(route.permission)).map((route) => ({ path: route.path, title: route.title }));
}

function AdminLayout() {
	return createElement(AdminFrame, { pages: useAdminNavigation() });
}

function routeOptions({ besideError: _besideError, detail: _detail, ...options }: AdminScreenRoute): object {
	return options;
}

function layoutRoute(root: RootRoute, routes: readonly AdminRoute[], written: readonly AdminScreenRoute[]) {
	const value = written.flatMap(({ besideError }) => besideError ?? []);
	return createRoute({
		component: () => createElement(BesideErrorsContext.Provider, { value }, createElement(AdminLayout)),
		getParentRoute: () => root,
		id: "_admin",
		staticData: { adminRoutes: routes },
	});
}

type AdminLayoutRoute = ReturnType<typeof layoutRoute>;

function screenRoute<const TPath extends string>(
	layout: AdminLayoutRoute,
	path: TPath,
	written: AdminScreenRoute,
	staticData: { readonly permission: Permission; readonly title: string },
) {
	return createRoute({ ...routeOptions(written), getParentRoute: () => layout, path, staticData });
}

function screenRoutes(layout: AdminLayoutRoute, screen: AdminScreen, written: ReturnType<AdminScreen["bind"]>) {
	const { route } = screen;
	const page = screenRoute(layout, route.path, written, { permission: route.permission, title: route.title });
	if (route.detail === undefined || written.detail === undefined) {
		return [page];
	}
	return [page, screenRoute(layout, route.detail.path, written.detail, { permission: route.permission, title: route.detail.title })];
}

type ScreenPath<TScreen> =
	TScreen extends AdminScreen<infer TPage>
		? TPage["path"] | (TPage extends { readonly detail: { readonly path: infer TDetail extends string } } ? TDetail : never)
		: never;

type ScreenRoute<TPath extends string> = TPath extends string ? ReturnType<typeof screenRoute<TPath>> : never;

// The route tree names every admin path as its own route, so a typed link to an admin page asks only for that path's params.
export type AdminAreaRoute<TScreens extends readonly AdminScreen[]> =
	AdminLayoutRoute | ReturnType<typeof adminIndexRoute> | ScreenRoute<ScreenPath<ReadyScreen | TScreens[number]>>;

export function adminApp<const TScreens extends readonly AdminScreen[]>(
	options: AdminAppOptions & { readonly screens: TScreens },
): ClientModule<AdminAreaRoute<TScreens>, never>;
export function adminApp({ screens: own }: AdminAppOptions): ClientModule<AnyRoute, never> {
	function inPlace(ready: readonly AdminScreen[]) {
		return ready.map((screen) => own.find(({ page }) => page === screen.page) ?? screen);
	}
	const [people, operation] = [inPlace(peopleScreens), inPlace(operationScreens)];
	const added = own.filter((screen) => ![...people, ...operation].includes(screen));
	const screens = [...people, ...Arr.sortWith(added, ({ page }) => page.path, Order.String), ...operation];
	const routes = screens.map((screen) => screen.route);
	const contracts = Object.fromEntries(screens.map((screen) => [screen.page.path, screen.page.contract]));
	function connect(clientsFor: BindContracts, connection: ModuleConnection) {
		return {
			routes: (root: RootRoute) => {
				const written = screens.map((screen) => screen.bind(clientsFor, connection));
				const layout = layoutRoute(root, routes, written);
				const pages = Arr.zip(screens, written).flatMap(([screen, routed]) => screenRoutes(layout, screen, routed));
				return [adminIndexRoute(root, routes), layout.addChildren(pages)];
			},
		};
	}
	return { connect, contracts };
}
