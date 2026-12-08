import { type AnyRouter, rootRouteId, useRouter, useRouterState } from "@tanstack/react-router";
import { type ComponentType, createElement, Fragment, type ReactNode } from "react";
import { PermissionBoundary } from "#adapters/permissionBoundary.ts";
import { LoadFailureContext } from "#client/adapters/routeLoadFailure.ts";
import type { AppConnection } from "#client/app.ts";
import { marketingLocation } from "#client/marketingRoutes.ts";
import type { RegisteredSession } from "#client/module.ts";
import { type FailureLayout, FailureMessage } from "#client/QueryView.ts";
import { ShellQueryProvider } from "#client/shellQuery.ts";
import { ConnectionProvider } from "#client/useConnectionStatus.ts";

function PassThrough({ children }: { readonly children: ReactNode }): ReactNode {
	return createElement(Fragment, null, children);
}

export interface Shell {
	readonly connection: AppConnection | undefined;
	readonly forbidden: ReactNode;
	readonly loadFailure: ComponentType<FailureLayout>;
	readonly session: () => RegisteredSession | null | undefined;
	readonly shell: ComponentType<{ readonly children: ReactNode }> | undefined;
}

const shells = new WeakMap<AnyRouter, Shell>();

// The router renders its InnerWrap again whenever the provider above it renders, so the boundary reads the session as it is now.
export function SessionShell(props: { readonly children: ReactNode }) {
	const router = useRouter<AnyRouter>();
	const { connection, forbidden, loadFailure, session, shell } = shells.get(router) ?? {
		connection: undefined,
		forbidden: null,
		loadFailure: FailureMessage,
		session: () => undefined,
		shell: undefined,
	};
	// The first render has no matches until its load finishes, so it reads the routes the location will match, and a prerendered page hydrates without the shell.
	const bare = useRouterState({
		router,
		select: (state) =>
			state.matches.length > 0
				? state.matches.some((match) => match.staticData.marketing === true || (match.routeId === rootRouteId && match.status === "error"))
				: marketingLocation(router, state.location.pathname),
	});
	const page = bare ? props.children : createElement(ShellQueryProvider, null, createElement(shell ?? PassThrough, null, props.children));
	const children = createElement(LoadFailureContext.Provider, { value: loadFailure }, page);
	const bounded = createElement(PermissionBoundary, { children, fallback: forbidden, session: session() });
	return connection === undefined ? bounded : createElement(ConnectionProvider, { client: connection }, bounded);
}

export function holdShell(router: AnyRouter, shell: Shell): void {
	shells.set(router, shell);
}
