import { type AnyRoute, type AnyRouter, createRoute, Outlet, useMatches, useRouter } from "@tanstack/react-router";
import { Array as Arr, Option, Order } from "effect";
import { type ComponentType, createElement, type ReactNode } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import type { BindContracts, ClientModule, ModuleConnection, RootRoute } from "@shivaedev/react/client/module.ts";
import { adminIndexRoute } from "#client/adapters/adminIndexRoute.ts";
import { shellKnowing } from "#client/besideErrors.ts";
import { ErrorsView } from "#client/ErrorsView.tsx";
import { JobsView } from "#client/JobsView.ts";
import { SignedInSessions } from "#client/SignedInSessions.tsx";
import type { AdminScreenRoute, AdminScreenRoutes, DetailBelowPage, ScreenPage } from "#client/screenPage.ts";
import { UsersView } from "#client/UsersView.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { type AdminRoute, type ChecksPermission, permissionOf } from "#page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";

export interface AdminNavigation {
	readonly path: string;
	readonly title: string;
}

export interface AdminShellProps {
	readonly children?: ReactNode;
	readonly pages: readonly AdminNavigation[];
	readonly title: string;
}

export interface AdminScreen<TPage extends ScreenPage = ScreenPage> {
	readonly bind: (clientsFor: BindContracts, connection: ModuleConnection) => AdminScreenRoute & { readonly detail?: AdminScreenRoute };
	readonly page: TPage;
	readonly route: AdminRoute;
}

// The screen binds its page's own contract here, so each screen keeps its client's type inside the app's list of screens.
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

const readyScreens = [
	adminScreen(ErrorsPage, () => ({ component: ErrorsView })),
	adminScreen(JobsPage, () => ({ component: JobsView })),
	adminScreen(SessionsPage, () => ({ component: SignedInSessions })),
	adminScreen(UsersPage, () => ({ component: UsersView })),
] as const;

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly adminRoutes?: readonly AdminRoute[];
	}
}

export interface AdminAppOptions {
	readonly screens: readonly AdminScreen[];
	readonly shell: ComponentType<AdminShellProps>;
}

const LAYOUT_ID = "/_admin";

export function useAdminNavigation(): readonly AdminNavigation[] {
	const allowed = useCan();
	const layout: AnyRoute | undefined = useRouter<AnyRouter>().routesById[LAYOUT_ID];
	const routes = layout?.options.staticData?.adminRoutes ?? [];
	return routes.filter((route) => allowed(route.permission)).map((route) => ({ path: route.path, title: route.title }));
}

function useTitle(): string {
	return useMatches({ select: (matches) => matches.findLast((match) => match.staticData.title !== undefined)?.staticData.title ?? "" });
}

function AdminLayout({ shell }: { readonly shell: ComponentType<AdminShellProps> }) {
	return createElement(shell, { pages: useAdminNavigation(), title: useTitle() }, createElement(Outlet));
}

function routeOptions({ besideError: _besideError, detail: _detail, ...options }: AdminScreenRoute): object {
	return options;
}

function layoutRoute(root: RootRoute, routes: readonly AdminRoute[], shell: ComponentType<AdminShellProps>) {
	return createRoute({
		component: () => createElement(AdminLayout, { shell }),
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
	AdminLayoutRoute | ReturnType<typeof adminIndexRoute> | ScreenRoute<ScreenPath<(typeof readyScreens)[number] | TScreens[number]>>;

export function adminApp<const TScreens extends readonly AdminScreen[]>(
	options: AdminAppOptions & { readonly screens: TScreens },
): ClientModule<AdminAreaRoute<TScreens>, never>;
export function adminApp({ screens: own, shell }: AdminAppOptions): ClientModule<AnyRoute, never> {
	const ready = readyScreens.filter((screen) => !own.some(({ page }) => page === screen.page));
	const screens = Arr.sortWith([...ready, ...own], ({ page }) => page.path, Order.String);
	const routes = screens.map((screen) => screen.route);
	const contracts = Object.fromEntries(screens.map((screen) => [screen.page.path, screen.page.contract]));
	function connect(clientsFor: BindContracts, connection: ModuleConnection) {
		return {
			routes: (root: RootRoute) => {
				const written = screens.map((screen) => screen.bind(clientsFor, connection));
				const layout = layoutRoute(root, routes, shellKnowing(written, shell));
				const pages = Arr.zip(screens, written).flatMap(([screen, routed]) => screenRoutes(layout, screen, routed));
				return [adminIndexRoute(root, routes), layout.addChildren(pages)];
			},
		};
	}
	return { connect, contracts };
}
