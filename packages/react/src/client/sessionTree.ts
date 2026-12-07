import { type AnyRoute, createRoute, type RouteComponent } from "@tanstack/react-router";
import { type FileRoutes, fileRoutesOf, refuseSharedPaths } from "#client/adapters/fileRouteTree.ts";
import { refuseGuardedMarketing } from "#client/adapters/refuseGuardedMarketing.ts";
import type { AppConnection } from "#client/app.ts";
import { claimsHome, homeRoutes } from "#client/marketingRoutes.ts";
import type { RootRoute, ShellQuery } from "#client/module.ts";
import { type SessionRootOptions, sessionRoot } from "#client/sessionRoot.ts";

// An app's file-route tree carries its root's own `hidden` and `notFound`, so the router takes them only when it builds the root itself.
export type SessionRouteTree<TTree extends AnyRoute = AnyRoute> =
	| (SessionRootOptions & { readonly routeTree?: undefined })
	| { readonly hidden?: never; readonly notFound?: never; readonly routeTree: TTree };

export type SessionTreeOptions<TRoute extends AnyRoute, TShell extends ShellQuery, TTree extends AnyRoute> = SessionRouteTree<TTree> & {
	readonly connection: AppConnection<TRoute, TShell>;
	readonly home?: RouteComponent | undefined;
	readonly signedIn: boolean;
};

export function sessionTree<TRoute extends AnyRoute, TShell extends ShellQuery, TTree extends AnyRoute>({
	connection,
	hidden,
	home,
	notFound,
	routeTree,
	signedIn,
}: SessionTreeOptions<TRoute, TShell, TTree>) {
	const { files, root }: { readonly files: readonly FileRoutes<TTree>[]; readonly root: RootRoute } =
		routeTree === undefined ? { files: [], root: sessionRoot({ hidden, notFound }) } : fileRoutesOf(routeTree);
	const routes: readonly (FileRoutes<TTree> | TRoute)[] = [...files, ...connection.routes(root)];
	refuseSharedPaths(files, routes.slice(files.length));
	refuseGuardedMarketing(routes);
	const children = homeRoutes(
		routes,
		(others) => (home === undefined || claimsHome(others) ? [] : [createRoute({ component: home, getParentRoute: () => root, path: "/" })]),
		signedIn,
	);
	return {
		// A file tree's root is the app's own module-level route, and the router reads its children only while it is built, so the root
		// gets its generated children back for the router of the next session.
		restore: () => (routeTree === undefined ? undefined : root.addChildren([...files])),
		tree: root.addChildren([...children]),
	};
}
