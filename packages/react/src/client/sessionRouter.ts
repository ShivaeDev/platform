import {
	type AnyRoute,
	type AnyRouter,
	createRoute,
	createRouter,
	type RouteComponent,
	type RouterHistory,
	type SearchParser,
	type SearchSerializer,
	useRouter,
} from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type ComponentType, createElement, type ErrorInfo, Fragment, type ReactNode } from "react";
import { PermissionBoundary } from "#adapters/permissionBoundary.ts";
import { navigateTo } from "#client/adapters/navigateTo.ts";
import { LoadFailureContext, RecoveryRuntimeContext, RouteLoadFailure } from "#client/adapters/routeLoadFailure.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import type { RegisteredAuth, RegisteredSession } from "#client/module.ts";
import { type FailureLayout, FailureMessage } from "#client/QueryView.ts";
import { type SessionRootOptions, sessionRoot } from "#client/sessionRoot.ts";
import type { RecoveryRuntime } from "#client/useTransientRecovery.ts";
import { Forbidden } from "#Forbidden.ts";
import { signInRedirect } from "#signInRedirect.ts";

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

export interface SessionRouterOptions<TRoute extends AnyRoute> extends SessionRouting {
	readonly auth: RegisteredAuth;
	readonly connection: AppConnection<TRoute>;
	readonly history?: RouterHistory | undefined;
	readonly registry: AtomRegistry.AtomRegistry;
	readonly session?: (() => RegisteredSession | null | undefined) | undefined;
}

export const SIGN_IN = "/sign-in";

function childrenOf(route: AnyRoute): readonly AnyRoute[] {
	return Array.isArray(route.children) ? route.children : [];
}

// A pathless layout route passes its children's paths through, so they claim / as well.
function claimsHome(routes: readonly AnyRoute[]): boolean {
	return routes.some((route) => ("path" in route.options ? route.options.path === "/" : claimsHome(childrenOf(route))));
}

function PassThrough({ children }: { readonly children: ReactNode }): ReactNode {
	return createElement(Fragment, null, children);
}

interface Shell {
	readonly forbidden: ReactNode;
	readonly loadFailure: ComponentType<FailureLayout>;
	readonly runtime: RecoveryRuntime | undefined;
	readonly session: () => RegisteredSession | null | undefined;
	readonly shell: ComponentType<{ readonly children: ReactNode }>;
}

const shells = new WeakMap<AnyRouter, Shell>();

// The router renders its InnerWrap again whenever the provider above it renders, so the boundary reads the session as it is now.
function SessionShell(props: { readonly children: ReactNode }) {
	const router = useRouter<AnyRouter>();
	const { forbidden, loadFailure, runtime, session, shell } = shells.get(router) ?? {
		forbidden: null,
		loadFailure: FailureMessage,
		runtime: undefined,
		session: () => undefined,
		shell: PassThrough,
	};
	const shown = createElement(LoadFailureContext.Provider, { value: loadFailure }, createElement(shell, null, props.children));
	const children = runtime === undefined ? shown : createElement(RecoveryRuntimeContext.Provider, { value: runtime }, shown);
	return createElement(PermissionBoundary, { children, fallback: forbidden, session: session() });
}

export function sessionRouter<TRoute extends AnyRoute>({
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
}: SessionRouterOptions<TRoute>) {
	const root = sessionRoot({ hidden, notFound });
	const routes = connection.routes(root);
	const router = createRouter({
		context: {
			adminPages: connection.adminPages,
			auth,
			modules: connection.modules,
			navigate: (href: string) => navigateTo(router, href),
			redirects: { signedOut: signInRedirect(signIn) },
			registry,
			session,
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
			...routes,
			...(home === undefined || claimsHome(routes) ? [] : [createRoute({ component: home, getParentRoute: () => root, path: "/" })]),
		]),
	});
	shells.set(router, { forbidden, loadFailure, runtime: connection.runtime, session, shell });
	return router;
}

export type SessionRouter<TApp extends ClientApp> = ReturnType<typeof sessionRouter<TApp extends ClientApp<infer TRoute> ? TRoute : never>>;
