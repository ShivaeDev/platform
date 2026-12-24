import { type AnyRoute, createRoute, createRouter, type RouteComponent, type RouterHistory } from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type ComponentType, createElement, type ReactNode } from "react";
import { navigateTo } from "#client/adapters/navigateTo.ts";
import { RouteLoadFailure } from "#client/adapters/RouteLoadFailure.ts";
import { refuseGuardedMarketing } from "#client/adapters/refuseGuardedMarketing.ts";
import { refuseSharedPaths } from "#client/adapters/refuseSharedPaths.ts";
import { wrapErrorScreens } from "#client/adapters/wrapErrorScreens.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import { browserHistory } from "#client/browserHistory.ts";
import { reportCrash } from "#client/crashReports.ts";
import { FailureScreen } from "#client/FailureScreen.ts";
import { guardBranch } from "#client/guardBranch.ts";
import { installedPage } from "#client/hostOrigin.ts";
import { invitedPage, SIGN_IN } from "#client/invitedPage.ts";
import { claimsHome, homeRoutes, openOnSignIn } from "#client/marketingRoutes.ts";
import type { RegisteredSession, ShellQuery } from "#client/module.ts";
import { defaultQueryLook } from "#client/QueryLookContext.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { SessionShell } from "#client/SessionShell.ts";
import { type SessionRootOptions, sessionRoot } from "#client/sessionRoot.ts";
import type { ShellBrand } from "#client/shellQuery.ts";
import { startsPagesAtTheTop } from "#client/startsPagesAtTheTop.ts";
import { writtenSearch } from "#client/writtenSearch.ts";
import type { QueryRouteRedirect } from "#queryRouteFailure.ts";
import { signInRedirect } from "#signInRedirect.ts";

export interface SessionRouting extends SessionRootOptions {
	readonly home?: RouteComponent | undefined;
	readonly loadFailure?: ComponentType<FailureLayout> | undefined;
	readonly notices?: ComponentType<{ readonly children: ReactNode }> | undefined;
	readonly queryFailure?: ComponentType<FailureLayout> | undefined;
	readonly queryLoading?: ComponentType | undefined;
	readonly shell?: ComponentType<{ readonly children: ReactNode }> | undefined;
}

export interface SessionRouterOptions<TRoute extends AnyRoute, TShell extends ShellQuery = ShellQuery> extends SessionRouting {
	readonly connection: AppConnection<TRoute, TShell>;
	readonly history?: RouterHistory | undefined;
	readonly registry: AtomRegistry.AtomRegistry;
	readonly session?: (() => RegisteredSession | null | undefined) | undefined;
}

export function sessionRouter<TRoute extends AnyRoute, TShell extends ShellQuery = never>({
	connection,
	history,
	home,
	loadFailure = FailureScreen,
	notFound,
	notices,
	queryFailure = defaultQueryLook.failure,
	queryLoading = defaultQueryLook.loading,
	registry,
	session = () => undefined,
	shell,
}: SessionRouterOptions<TRoute, TShell>) {
	const signedIn = session() !== null && session() !== undefined;
	const root = sessionRoot({ notFound, shell: signedIn ? connection.modules.find((part) => part.shell !== undefined)?.shell : undefined });
	const routes = connection.routes(root);
	refuseGuardedMarketing(routes);
	refuseSharedPaths(routes);
	const topLevel = homeRoutes(
		routes,
		(others) => (home === undefined || claimsHome(others) ? [] : [createRoute({ component: home, getParentRoute: () => root, path: "/" })]),
		signedIn,
	);
	if (!signedIn && installedPage()) {
		openOnSignIn(topLevel, SIGN_IN);
	}
	for (const route of topLevel) {
		guardBranch(route);
	}
	const queryLook = { failure: queryFailure, loading: queryLoading };
	const router = createRouter({
		context: {
			modules: connection.modules,
			navigate: (href: string) => navigateTo(router, href),
			redirects: { invited: (location): QueryRouteRedirect => signInRedirect(invitedPage(router))(location), signedOut: signInRedirect(SIGN_IN) },
			registry,
			session,
		},
		defaultErrorComponent: RouteLoadFailure,
		defaultOnCatch: (error) => reportCrash(router, registry, error),
		defaultPendingMs: Number.POSITIVE_INFINITY,
		// On "viewport" every row of a long list would open its page's query, wanted or not.
		defaultPreload: "intent",
		// The page of another record is another page, so nothing one record's page holds shows on the next one's.
		defaultRemountDeps: ({ params }) => params,
		disableGlobalCatchBoundary: true,
		history: history ?? browserHistory(),
		InnerWrap: ({ children }) => createElement(SessionShell, { children, connection, loadFailure, notices, queryLook, session, shell }),
		...writtenSearch(),
		routeTree: root.addChildren([...topLevel]),
		scrollRestoration: true,
	});
	for (const route of topLevel) {
		wrapErrorScreens(router, route);
	}
	startsPagesAtTheTop(router);
	const branded: typeof router & ShellBrand<TShell> = router;
	return branded;
}

export type SessionRouter<TApp extends ClientApp> =
	TApp extends ClientApp<infer TRoute, infer TShell> ? ReturnType<typeof sessionRouter<TRoute, TShell>> : never;
