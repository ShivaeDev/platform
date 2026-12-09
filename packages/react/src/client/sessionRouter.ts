import {
	type AnyRoute,
	createRoute,
	createRouter,
	type RouteComponent,
	type RouterHistory,
	type SearchParser,
	type SearchSerializer,
} from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ComponentType, ReactNode } from "react";
import { navigateTo } from "#client/adapters/navigateTo.ts";
import { refuseGuardedMarketing } from "#client/adapters/refuseGuardedMarketing.ts";
import { refuseSharedPaths } from "#client/adapters/refuseSharedPaths.ts";
import { RouteLoadFailure } from "#client/adapters/routeLoadFailure.ts";
import { reportBrowserError } from "#client/adapters/useBrowserErrors.ts";
import { type AdminShellProps, adminLayoutRoute } from "#client/adminLayoutRoute.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import { claimsHome, homeRoutes } from "#client/marketingRoutes.ts";
import type { RegisteredAuth, RegisteredSession, ShellQuery } from "#client/module.ts";
import { type FailureLayout, FailureMessage } from "#client/QueryView.ts";
import { guardBranch } from "#client/sessionGuards.ts";
import { type SessionRootOptions, sessionRoot } from "#client/sessionRoot.ts";
import { sessionShell } from "#client/sessionShell.ts";
import type { ShellBrand } from "#client/shellQuery.ts";
import { signInRedirect } from "#signInRedirect.ts";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly marketing?: true;
		readonly title?: string;
	}
}

export interface SessionRouting extends SessionRootOptions {
	readonly adminShell?: ComponentType<AdminShellProps>;
	readonly home?: RouteComponent;
	readonly loadFailure?: ComponentType<FailureLayout>;
	readonly notices?: ComponentType<{ readonly children: ReactNode }>;
	readonly parseSearch?: SearchParser;
	readonly shell?: ComponentType<{ readonly children: ReactNode }>;
	readonly stringifySearch?: SearchSerializer;
}

export interface SessionRouterOptions<TRoute extends AnyRoute, TShell extends ShellQuery = ShellQuery> extends SessionRouting {
	readonly auth: RegisteredAuth;
	readonly connection: AppConnection<TRoute, TShell>;
	readonly history?: RouterHistory | undefined;
	readonly registry: AtomRegistry.AtomRegistry;
	readonly session?: (() => RegisteredSession | null | undefined) | undefined;
}

export const SIGN_IN = "/sign-in";

export function sessionRouter<TRoute extends AnyRoute, TShell extends ShellQuery = never>({
	adminShell,
	auth,
	connection,
	history,
	home,
	loadFailure = FailureMessage,
	notFound,
	notices,
	parseSearch,
	registry,
	session = () => undefined,
	shell,
	stringifySearch,
}: SessionRouterOptions<TRoute, TShell>) {
	const signedIn = session() !== null && session() !== undefined;
	const root = sessionRoot({ notFound, shell: signedIn ? connection.modules.find((part) => part.shell !== undefined)?.shell : undefined });
	const layout = adminLayoutRoute(root, connection.adminPages, adminShell);
	const adminRoutes = connection.adminRoutes(layout);
	const routes = [...connection.routes(root), ...(adminRoutes.length === 0 ? [] : [layout.addChildren([...adminRoutes])])];
	refuseGuardedMarketing(routes);
	refuseSharedPaths(routes);
	const topLevel = homeRoutes(
		routes,
		(others) => (home === undefined || claimsHome(others) ? [] : [createRoute({ component: home, getParentRoute: () => root, path: "/" })]),
		signedIn,
	);
	for (const route of topLevel) {
		guardBranch(route);
	}
	const router = createRouter({
		context: {
			adminPages: connection.adminPages,
			auth,
			modules: connection.modules,
			navigate: (href: string) => navigateTo(router, href),
			redirects: { signedOut: signInRedirect(SIGN_IN) },
			registry,
			session,
		},
		defaultErrorComponent: RouteLoadFailure,
		defaultOnCatch: (error) => reportBrowserError("error", error),
		defaultPendingMs: Number.POSITIVE_INFINITY,
		disableGlobalCatchBoundary: true,
		InnerWrap: sessionShell({ connection, loadFailure, notices, session, shell }),
		...(history === undefined ? {} : { history }),
		...(parseSearch === undefined ? {} : { parseSearch }),
		...(stringifySearch === undefined ? {} : { stringifySearch }),
		routeTree: root.addChildren([...topLevel]),
	});
	const branded: typeof router & ShellBrand<TShell> = router;
	return branded;
}

export type SessionRouter<TApp extends ClientApp> =
	TApp extends ClientApp<infer TRoute, infer TShell> ? ReturnType<typeof sessionRouter<TRoute, TShell>> : never;
