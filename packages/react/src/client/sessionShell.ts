import { type AnyRouter, rootRouteId, type StaticDataRouteOption, useRouter, useRouterState } from "@tanstack/react-router";
import { type ComponentType, createElement, Fragment, type ReactNode } from "react";
import { PermissionBoundary } from "#adapters/permissionBoundary.ts";
import { LoadFailureContext } from "#client/adapters/routeLoadFailure.ts";
import { Pages, useShellGeneration } from "#client/adapters/shellRecovery.ts";
import type { AppConnection } from "#client/app.ts";
import type { RegisteredSession } from "#client/module.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { ShellQueryProvider } from "#client/shellQuery.ts";
import { ConnectionProvider } from "#client/useConnectionStatus.ts";

function PassThrough({ children }: { readonly children: ReactNode }): ReactNode {
	return createElement(Fragment, null, children);
}

export interface Shell {
	readonly connection: AppConnection;
	readonly loadFailure: ComponentType<FailureLayout>;
	readonly notices: ComponentType<{ readonly children: ReactNode }> | undefined;
	readonly session: () => RegisteredSession | null | undefined;
	readonly shell: ComponentType<{ readonly children: ReactNode }> | undefined;
}

function outsideShell(staticData: StaticDataRouteOption | undefined, signedIn: boolean): boolean {
	return staticData?.marketing === true || (signedIn && staticData?.signedOut === true);
}

// The router renders its InnerWrap again whenever the provider above it renders, so the boundary and the shell read the session as it is now. A signed-in viewer reaches a guest-only page only while the auth owner still reports a session the server has ended, so the signed-in shell, with its way to sign out, never wraps one.
export function sessionShell({ connection, loadFailure, notices, session, shell }: Shell) {
	return function SessionShell(props: { readonly children: ReactNode }) {
		const router = useRouter<AnyRouter>();
		const generation = useShellGeneration(router);
		const current = session();
		const signedIn = current !== null && current !== undefined;
		// The first render has no matches until its load finishes, so it reads the routes the location will match, and a prerendered page hydrates without the shell.
		const bare = useRouterState({
			router,
			select: (state) =>
				state.matches.length > 0
					? state.matches.some((match) => outsideShell(match.staticData, signedIn) || (match.routeId === rootRouteId && match.status === "error"))
					: router.getMatchedRoutes(state.location.pathname)[0].some((route) => outsideShell(route.options.staticData, signedIn)),
		});
		const routes = createElement(Pages, null, props.children);
		const page = bare ? routes : createElement(ShellQueryProvider, null, createElement(shell ?? PassThrough, null, routes));
		const children = createElement(
			LoadFailureContext.Provider,
			{ key: generation, value: loadFailure },
			createElement(notices ?? PassThrough, null, page),
		);
		return createElement(ConnectionProvider, { client: connection }, createElement(PermissionBoundary, { children, session: current }));
	};
}
