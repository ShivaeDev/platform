import { type AnyRoute, createRoute, Outlet, type RouteComponent, useMatches } from "@tanstack/react-router";
import { type ComponentType, createElement, type ReactNode } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import type { BindContracts, ClientModule, ModuleConnection, RootRoute } from "@shivaedev/react/client/module.ts";
import { adminIndexRoute } from "#client/adapters/adminIndexRoute.ts";
import type { AdminPage, AdminRoute } from "#page.ts";

export interface AdminNavigation {
	readonly path: string;
	readonly title: string;
}

export interface AdminShellProps {
	readonly children?: ReactNode;
	readonly pages: readonly AdminNavigation[];
	readonly title: string;
}

export type AdminScreenRoute = { readonly component: RouteComponent } & Readonly<Record<string, unknown>>;

type ScreenPage = AdminPage & { readonly contract: ClientContract };

type DetailRoutes<TPage extends ScreenPage> = TPage["route"] extends { readonly detail: object }
	? { readonly detail: AdminScreenRoute }
	: { readonly detail?: never };

export type AdminScreenRoutes<TPage extends ScreenPage> = AdminScreenRoute & DetailRoutes<TPage>;

export interface AdminScreen<TPage extends ScreenPage = ScreenPage> {
	readonly bind: (clientsFor: BindContracts, connection: ModuleConnection) => AdminScreenRoute & { readonly detail?: AdminScreenRoute };
	readonly page: TPage;
}

// The screen binds its page's own contract here, so each screen keeps its client's type inside the app's list of screens.
export function adminScreen<const TPage extends ScreenPage>(
	page: TPage,
	routes: (client: ContractClient<TPage["contract"]>, connection: ModuleConnection) => AdminScreenRoutes<TPage>,
): AdminScreen<TPage> {
	return { bind: (clientsFor, connection) => routes(clientsFor({ page: page.contract }).page, connection), page };
}

export interface AdminAppOptions {
	readonly screens: readonly AdminScreen[];
	readonly shell: ComponentType<AdminShellProps>;
}

function useAdminNavigation(routes: readonly AdminRoute[]): readonly AdminNavigation[] {
	const allowed = useCan();
	return routes.filter((route) => allowed(route.permission)).map((route) => ({ path: route.path, title: route.title }));
}

function useTitle(): string {
	return useMatches({ select: (matches) => matches.findLast((match) => match.staticData.title !== undefined)?.staticData.title ?? "" });
}

interface AdminLayoutProps {
	readonly routes: readonly AdminRoute[];
	readonly shell: ComponentType<AdminShellProps>;
}

function AdminLayout({ routes, shell }: AdminLayoutProps) {
	return createElement(shell, { pages: useAdminNavigation(routes), title: useTitle() }, createElement(Outlet));
}

function routeOptions({ detail: _detail, ...options }: AdminScreenRoute): object {
	return options;
}

function layoutRoute(root: RootRoute, layout: AdminLayoutProps) {
	return createRoute({ component: () => createElement(AdminLayout, layout), getParentRoute: () => root, id: "_admin" });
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
	const { route } = screen.page;
	const page = screenRoute(layout, route.path, written, { permission: route.permission, title: route.title });
	if (route.detail === undefined || written.detail === undefined) {
		return [page];
	}
	return [page, screenRoute(layout, route.detail.path, written.detail, { permission: route.permission, title: route.detail.title })];
}

type ScreenPath<TScreen> =
	TScreen extends AdminScreen<infer TPage>
		? TPage["route"]["path"] | (TPage["route"] extends { readonly detail: { readonly path: infer TDetail extends string } } ? TDetail : never)
		: never;

// The route tree names every admin path, so the app's typed links reach admin pages as they reach its other routes.
export type AdminAreaRoute<TScreens extends readonly AdminScreen[]> =
	| AdminLayoutRoute
	| ReturnType<typeof adminIndexRoute>
	| ReturnType<typeof screenRoute<ScreenPath<TScreens[number]>>>;

export interface AdminArea<TRoute extends AnyRoute = AnyRoute> {
	readonly module: ClientModule<TRoute>;
	readonly useNavigation: () => readonly AdminNavigation[];
}

export function adminApp<const TScreens extends readonly AdminScreen[]>(options: {
	readonly screens: TScreens;
	readonly shell: ComponentType<AdminShellProps>;
}): AdminArea<AdminAreaRoute<TScreens>>;
export function adminApp({ screens, shell }: AdminAppOptions): AdminArea {
	const routes = screens.map((screen) => screen.page.route);
	const contracts = Object.fromEntries(screens.map((screen) => [screen.page.route.path, screen.page.contract]));
	function connect(clientsFor: BindContracts, connection: ModuleConnection) {
		return {
			routes: (root: RootRoute) => {
				const layout = layoutRoute(root, { routes, shell });
				const pages = screens.flatMap((screen) => screenRoutes(layout, screen, screen.bind(clientsFor, connection)));
				return [adminIndexRoute(root, routes), layout.addChildren(pages)];
			},
		};
	}
	return { module: { connect, contracts }, useNavigation: () => useAdminNavigation(routes) };
}
