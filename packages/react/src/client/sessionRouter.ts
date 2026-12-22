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
import { type ComponentType, createElement, type ReactNode } from "react";
import { navigateTo } from "#client/adapters/navigateTo.ts";
import { RouteLoadFailure } from "#client/adapters/RouteLoadFailure.ts";
import { refuseGuardedMarketing } from "#client/adapters/refuseGuardedMarketing.ts";
import { refuseSharedPaths } from "#client/adapters/refuseSharedPaths.ts";
import { wrapErrorScreens } from "#client/adapters/wrapErrorScreens.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import { reportCrash } from "#client/crashReports.ts";
import { FailureScreen } from "#client/FailureScreen.ts";
import { guardBranch } from "#client/guardBranch.ts";
import { installedPage } from "#client/hostOrigin.ts";
import { claimsHome, homeRoutes, openOnSignIn } from "#client/marketingRoutes.ts";
import type { RegisteredAuth, RegisteredSession, ShellQuery } from "#client/module.ts";
import { defaultQueryLook } from "#client/QueryLookContext.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { SessionShell } from "#client/SessionShell.ts";
import { type SessionRootOptions, sessionRoot } from "#client/sessionRoot.ts";
import type { ShellBrand } from "#client/shellQuery.ts";
import { signInRedirect } from "#signInRedirect.ts";

export interface SessionRouting extends SessionRootOptions {
	readonly home?: RouteComponent | undefined;
	readonly loadFailure?: ComponentType<FailureLayout> | undefined;
	readonly notices?: ComponentType<{ readonly children: ReactNode }> | undefined;
	readonly parseSearch?: SearchParser | undefined;
	readonly queryFailure?: ComponentType<FailureLayout> | undefined;
	readonly queryLoading?: ComponentType | undefined;
	readonly shell?: ComponentType<{ readonly children: ReactNode }> | undefined;
	readonly stringifySearch?: SearchSerializer | undefined;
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
	auth,
	connection,
	history,
	home,
	loadFailure = FailureScreen,
	notFound,
	notices,
	parseSearch,
	queryFailure = defaultQueryLook.failure,
	queryLoading = defaultQueryLook.loading,
	registry,
	session = () => undefined,
	shell,
	stringifySearch,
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
			auth,
			modules: connection.modules,
			navigate: (href: string) => navigateTo(router, href),
			redirects: { signedOut: signInRedirect(SIGN_IN) },
			registry,
			session,
		},
		defaultErrorComponent: RouteLoadFailure,
		defaultOnCatch: (error) => reportCrash(router, registry, error),
		defaultPendingMs: Number.POSITIVE_INFINITY,
		disableGlobalCatchBoundary: true,
		InnerWrap: ({ children }) => createElement(SessionShell, { children, connection, loadFailure, notices, queryLook, session, shell }),
		...(history === undefined ? {} : { history }),
		...(parseSearch === undefined ? {} : { parseSearch }),
		...(stringifySearch === undefined ? {} : { stringifySearch }),
		routeTree: root.addChildren([...topLevel]),
	});
	for (const route of topLevel) {
		wrapErrorScreens(router, route);
	}
	const branded: typeof router & ShellBrand<TShell> = router;
	return branded;
}

export type SessionRouter<TApp extends ClientApp> =
	TApp extends ClientApp<infer TRoute, infer TShell> ? ReturnType<typeof sessionRouter<TRoute, TShell>> : never;
