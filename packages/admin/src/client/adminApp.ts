import { type AnyRoute, type AnyRouter, createRoute, Outlet, type RouteComponent, useMatches, useRouter } from "@tanstack/react-router";
import { type ComponentType, createElement, type ReactNode } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import type { BindContracts, ClientModule, ModuleConnection, RootRoute } from "@shivaedev/react/client/module.ts";
import { adminIndexRoute } from "#client/adapters/adminIndexRoute.ts";
import { RoleNamesContext } from "#client/RoleNamesContext.ts";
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

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly adminRoutes?: readonly AdminRoute[];
	}
}

declare module "@shivaedev/react/client/module.ts" {
	interface ModuleExtensions {
		readonly admin?: readonly AdminScreen[];
	}
}

export interface AdminAppOptions {
	readonly modules: readonly ClientModule[];
	readonly roleNames?: Readonly<Record<string, string>>;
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

function routeOptions({ detail: _detail, ...options }: AdminScreenRoute): object {
	return options;
}

function layoutRoute(
	root: RootRoute,
	routes: readonly AdminRoute[],
	shell: ComponentType<AdminShellProps>,
	roleNames: Readonly<Record<string, string>>,
) {
	return createRoute({
		component: () => createElement(RoleNamesContext.Provider, { value: roleNames }, createElement(AdminLayout, { shell })),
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

type ModuleScreen<TModules extends readonly ClientModule[]> = Extract<TModules[number], { readonly admin: readonly AdminScreen[] }>["admin"][number];

type ScreenRoute<TPath extends string> = TPath extends string ? ReturnType<typeof screenRoute<TPath>> : never;

// The route tree names every admin path as its own route, so a typed link to an admin page asks only for that path's params.
export type AdminAreaRoute<TModules extends readonly ClientModule[]> =
	| AdminLayoutRoute
	| ReturnType<typeof adminIndexRoute>
	| ScreenRoute<ScreenPath<ModuleScreen<TModules>>>;

export function adminApp<const TModules extends readonly ClientModule[]>(
	options: AdminAppOptions & { readonly modules: TModules },
): ClientModule<AdminAreaRoute<TModules>, never>;
export function adminApp({ modules, roleNames = {}, shell }: AdminAppOptions): ClientModule<AnyRoute, never> {
	const screens = modules.flatMap((module) => module.admin ?? []);
	const routes = screens.map((screen) => screen.page.route);
	const contracts = Object.fromEntries(screens.map((screen) => [screen.page.route.path, screen.page.contract]));
	function connect(clientsFor: BindContracts, connection: ModuleConnection) {
		return {
			routes: (root: RootRoute) => {
				const layout = layoutRoute(root, routes, shell, roleNames);
				const pages = screens.flatMap((screen) => screenRoutes(layout, screen, screen.bind(clientsFor, connection)));
				return [adminIndexRoute(root, routes), layout.addChildren(pages)];
			},
		};
	}
	return { connect, contracts };
}
