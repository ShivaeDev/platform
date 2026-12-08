import {
	type AnyRoute,
	type AnyRouter,
	createRoute,
	createRouter,
	type RouteComponent,
	type RouterHistory,
	rootRouteId,
	type SearchParser,
	type SearchSerializer,
	useRouter,
	useRouterState,
} from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type ComponentType, createElement, type ErrorInfo, Fragment, type ReactNode } from "react";
import { PermissionBoundary } from "#adapters/permissionBoundary.ts";
import { navigateTo } from "#client/adapters/navigateTo.ts";
import { refuseGuardedMarketing } from "#client/adapters/refuseGuardedMarketing.ts";
import { refuseSharedPaths } from "#client/adapters/refuseSharedPaths.ts";
import { LoadFailureContext, RouteLoadFailure } from "#client/adapters/routeLoadFailure.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import { endedSession } from "#client/endedSession.ts";
import { claimsHome, homeRoutes, marketingLocation } from "#client/marketingRoutes.ts";
import type { RegisteredAuth, RegisteredSession, ShellQuery } from "#client/module.ts";
import { type FailureLayout, FailureMessage } from "#client/QueryView.ts";
import { type SessionRootOptions, sessionRoot } from "#client/sessionRoot.ts";
import { type ShellBrand, ShellQueryProvider } from "#client/shellQuery.ts";
import { Forbidden } from "#Forbidden.ts";
import { signInRedirect } from "#signInRedirect.ts";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly marketing?: true;
		readonly title?: string;
	}
}

export interface SessionRouting extends SessionRootOptions {
	readonly forbidden?: ReactNode;
	readonly home?: RouteComponent;
	readonly loadFailure?: ComponentType<FailureLayout>;
	readonly onCatch?: ((error: unknown, errorInfo: ErrorInfo) => void) | undefined;
	readonly parseSearch?: SearchParser;
	readonly shell?: ComponentType<{ readonly children: ReactNode }>;
	readonly signIn?: string | undefined;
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

function PassThrough({ children }: { readonly children: ReactNode }): ReactNode {
	return createElement(Fragment, null, children);
}

interface Shell {
	readonly forbidden: ReactNode;
	readonly loadFailure: ComponentType<FailureLayout>;
	readonly session: () => RegisteredSession | null | undefined;
	readonly shell: ComponentType<{ readonly children: ReactNode }>;
}

const shells = new WeakMap<AnyRouter, Shell>();

// The router renders its InnerWrap again whenever the provider above it renders, so the boundary reads the session as it is now.
function SessionShell(props: { readonly children: ReactNode }) {
	const router = useRouter<AnyRouter>();
	const { forbidden, loadFailure, session, shell } = shells.get(router) ?? {
		forbidden: null,
		loadFailure: FailureMessage,
		session: () => undefined,
		shell: PassThrough,
	};
	// The first render has no matches until its load finishes, so it reads the routes the location will match, and a prerendered page hydrates without the shell.
	const bare = useRouterState({
		router,
		select: (state) =>
			state.matches.length > 0
				? state.matches.some((match) => match.staticData.marketing === true || (match.routeId === rootRouteId && match.status === "error"))
				: marketingLocation(router, state.location.pathname),
	});
	const page = bare ? props.children : createElement(ShellQueryProvider, null, createElement(shell, null, props.children));
	const children = createElement(LoadFailureContext.Provider, { value: loadFailure }, page);
	return createElement(PermissionBoundary, { children, fallback: forbidden, session: session() });
}

export function sessionRouter<TRoute extends AnyRoute, TShell extends ShellQuery = never>({
	auth,
	connection,
	forbidden = createElement(Forbidden, { to: "/" }),
	hidden,
	history,
	home,
	loadFailure = FailureMessage,
	notFound,
	onCatch,
	parseSearch,
	registry,
	session = () => undefined,
	shell = PassThrough,
	signIn = SIGN_IN,
	stringifySearch,
}: SessionRouterOptions<TRoute, TShell>) {
	const ending = endedSession(session, signInRedirect(signIn));
	const signedIn = session() !== null && session() !== undefined;
	const root = sessionRoot({ hidden, notFound, shell: signedIn ? connection.modules.find((part) => part.shell !== undefined)?.shell : undefined });
	const routes = connection.routes(root);
	refuseGuardedMarketing(routes);
	refuseSharedPaths(routes);
	const router = createRouter({
		context: {
			adminPages: connection.adminPages,
			auth,
			modules: connection.modules,
			navigate: (href: string) => navigateTo(router, href),
			redirects: { signedOut: ending.signedOut },
			registry,
			session: ending.current,
		},
		defaultErrorComponent: RouteLoadFailure,
		defaultPendingMs: Number.POSITIVE_INFINITY,
		disableGlobalCatchBoundary: true,
		InnerWrap: SessionShell,
		...(history === undefined ? {} : { history }),
		...(onCatch === undefined ? {} : { defaultOnCatch: onCatch }),
		...(parseSearch === undefined ? {} : { parseSearch }),
		...(stringifySearch === undefined ? {} : { stringifySearch }),
		routeTree: root.addChildren([
			...homeRoutes(
				routes,
				(others) => (home === undefined || claimsHome(others) ? [] : [createRoute({ component: home, getParentRoute: () => root, path: "/" })]),
				signedIn,
			),
		]),
	});
	shells.set(router, { forbidden, loadFailure, session: ending.current, shell });
	const branded: typeof router & ShellBrand<TShell> = router;
	return branded;
}

export type SessionRouter<TApp extends ClientApp> =
	TApp extends ClientApp<infer TRoute, infer TShell> ? ReturnType<typeof sessionRouter<TRoute, TShell>> : never;
